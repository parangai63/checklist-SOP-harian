import type { Device, Staff } from "@prisma/client";
import prisma from "../prismaClient";
import { HttpError, badRequest } from "../lib/httpError";
import { logActivity } from "../lib/activity";
import { assertPin, hashSecret, newToken, tokenId, verifySecret } from "../lib/secret";
import { addDevice, deviceFromToken } from "./deviceService";
import { isReviewer } from "./attendanceService";
import { toPublicStaff } from "./staffService";

// Cukup untuk satu shift sampai lewat tengah malam, lalu wajib masuk lagi.
const SESSION_HOURS = 16;
const MAX_FAILED = 5;
const LOCK_MINUTES = 15;

/** Nama untuk layar masuk. Terbuka tanpa login, jadi hanya id, nama, dan level. */
export function loginNames() {
  return prisma.staff.findMany({ where: { active: true }, select: { id: true, name: true, level: true }, orderBy: [{ level: "asc" }, { name: "asc" }] });
}

/**
 * Memeriksa PIN dengan batas percobaan. Percobaan dihitung dulu di database, baru PIN diperiksa,
 * sehingga banyak permintaan bersamaan tidak bisa melewati batas.
 */
export async function checkPin(staffId: string, pin: string) {
  const now = new Date();
  await prisma.staff.updateMany({ where: { id: staffId, lockedUntil: { lt: now } }, data: { lockedUntil: null, failedLogins: 0 } });
  const lockedUntil = new Date(now.getTime() + LOCK_MINUTES * 60_000);
  const { count } = await prisma.staff.updateMany({
    where: { id: staffId, lockedUntil: null, failedLogins: { lt: MAX_FAILED } },
    data: { failedLogins: { increment: 1 } },
  });
  if (!count) {
    // Hitungan penuh tetapi waktu kunci belum tercatat (misalnya server berhenti di tengah jalan).
    await prisma.staff.updateMany({ where: { id: staffId, lockedUntil: null }, data: { lockedUntil } });
    throw new HttpError(429, "PIN terlalu sering salah. Coba lagi nanti atau minta admin mereset PIN.");
  }

  const staff = await prisma.staff.findUniqueOrThrow({ where: { id: staffId } });
  if (await verifySecret(pin, staff.pinHash)) {
    await prisma.staff.update({ where: { id: staffId }, data: { failedLogins: 0, lockedUntil: null } });
    return staff;
  }
  if (staff.failedLogins >= MAX_FAILED) {
    await prisma.staff.update({ where: { id: staffId }, data: { lockedUntil } });
    throw new HttpError(429, `PIN salah ${MAX_FAILED} kali. Coba lagi dalam ${LOCK_MINUTES} menit atau minta admin mereset PIN.`);
  }
  return null;
}

/** Keterangan akun untuk layar: jenis perangkat, dan apakah boleh membuka Dashboard. */
export const signedIn = async (staff: Staff, device: Device) => ({ ...toPublicStaff(staff), shopDevice: device.isShop, reviewer: await isReviewer(staff) });

/** Perangkat yang belum dikenal (atau sudah dicabut) dicatat sebagai perangkat baru, dan tokennya ikut dikirim. */
export async function login(body: { staffId?: unknown; pin?: unknown }, client: { deviceToken: string; userAgent: string }) {
  if (typeof body.staffId !== "string" || typeof body.pin !== "string" || !body.pin) throw badRequest("Pilih nama dan isi PIN.");
  const found = await prisma.staff.findUnique({ where: { id: body.staffId } });
  if (!found?.active) throw new HttpError(401, "Akun tidak ditemukan atau sudah nonaktif.");
  const staff = await checkPin(found.id, body.pin);
  if (!staff) throw new HttpError(401, "PIN salah.");

  const known = await deviceFromToken(client.deviceToken);
  const added = known ? null : await addDevice(staff, client.userAgent);
  const device = known ?? added!.device;
  const token = newToken();
  const now = Date.now();
  await prisma.$transaction([
    prisma.session.deleteMany({ where: { expiresAt: { lt: new Date(now) } } }),
    prisma.session.create({
      data: { id: tokenId(token), staffId: staff.id, deviceId: device.id, expiresAt: new Date(now + SESSION_HOURS * 3600_000) },
    }),
  ]);
  return { token, staff: await signedIn(staff, device), ...(added ? { deviceToken: added.token } : {}) };
}

/** Sesi sah kalau belum kedaluwarsa, akun aktif, dan dipakai di perangkat tempat masuknya. */
export async function staffFromToken(token: string, deviceId: string): Promise<Staff | null> {
  if (!token) return null;
  const s = await prisma.session.findUnique({ where: { id: tokenId(token) }, include: { staff: true } });
  if (!s || s.deviceId !== deviceId || s.expiresAt.getTime() < Date.now() || !s.staff.active) return null;
  return s.staff;
}

export const logout = (token: string) => prisma.session.deleteMany({ where: { id: tokenId(token) } });

export async function changeOwnPin(staff: Staff, token: string, body: { oldPin?: unknown; newPin?: unknown }) {
  const newPin = assertPin(body.newPin);
  // PIN awal baru saja dipakai untuk masuk, jadi tidak ditanya lagi.
  if (!staff.mustChangePin) {
    if (typeof body.oldPin !== "string" || !(await checkPin(staff.id, body.oldPin))) throw badRequest("PIN lama salah.");
  }
  if (await verifySecret(newPin, staff.pinHash)) throw badRequest("PIN baru harus berbeda dari PIN lama.");
  const pinHash = await hashSecret(newPin);
  const [updated] = await prisma.$transaction([
    prisma.staff.update({ where: { id: staff.id }, data: { pinHash, mustChangePin: false } }),
    prisma.session.deleteMany({ where: { staffId: staff.id, id: { not: tokenId(token) } } }),
    logActivity(prisma, staff, { action: "update", entity: "staff", entityId: staff.id, summary: "Mengganti PIN sendiri" }),
  ]);
  return toPublicStaff(updated);
}
