// Perangkat didaftarkan sekali dengan kode kedai. Tanpa itu daftar nama staf tidak terlihat dan
// login ditolak.

import prisma from "../prismaClient";
import { HttpError, badRequest, notFound } from "../lib/httpError";
import { type Actor, logActivity } from "../lib/activity";
import { assertShopCode, hashSecret, newToken, tokenId, verifySecret } from "../lib/secret";

export const CODE_KEY = "shopCodeHash";
const MAX_FAILED = 10;
const LOCK_MINUTES = 15;
const TOUCH_MS = 10 * 60_000;

export async function setShopCode(code: unknown, actor: Actor) {
  const value = await hashSecret(assertShopCode(code));
  await prisma.$transaction([
    prisma.setting.upsert({ where: { key: CODE_KEY }, create: { key: CODE_KEY, value }, update: { value } }),
    logActivity(prisma, actor, { action: "update", entity: "settings", summary: "Mengganti kode kedai" }),
  ]);
}

/** Percobaan dihitung sebelum kode diperiksa, jadi permintaan bersamaan tidak lolos dari batas. */
async function takeAttempt(key: string) {
  await prisma.throttle.createMany({ data: { key }, skipDuplicates: true });
  // Kunci atau hitungan yang sudah lewat 15 menit dimulai dari nol.
  const now = Date.now();
  await prisma.throttle.updateMany({
    where: {
      key,
      OR: [{ lockedUntil: { lt: new Date(now) } }, { lockedUntil: null, updatedAt: { lt: new Date(now - LOCK_MINUTES * 60_000) } }],
    },
    data: { count: 0, lockedUntil: null },
  });
  const { count } = await prisma.throttle.updateMany({
    where: { key, lockedUntil: null, count: { lt: MAX_FAILED } },
    data: { count: { increment: 1 } },
  });
  if (!count) {
    await prisma.throttle.updateMany({ where: { key, lockedUntil: null }, data: { lockedUntil: new Date(now + LOCK_MINUTES * 60_000) } });
    throw new HttpError(429, `Terlalu banyak percobaan salah. Coba lagi dalam ${LOCK_MINUTES} menit.`);
  }
}

export async function registerDevice(body: { code?: unknown; label?: unknown }, client: string) {
  const label = typeof body.label === "string" ? body.label.trim().slice(0, 40) : "";
  if (!label) throw badRequest("Isi nama perangkat, misalnya Tablet bar.");
  const code = typeof body.code === "string" ? body.code.trim() : "";
  if (!code) throw badRequest("Isi kode kedai.");

  const setting = await prisma.setting.findUnique({ where: { key: CODE_KEY } });
  if (!setting) throw new HttpError(503, "Kode kedai belum dibuat di server.");
  const key = `device:${client}`;
  await takeAttempt(key);
  if (!(await verifySecret(code, String(setting.value)))) throw new HttpError(401, "Kode kedai salah.");

  const token = newToken();
  const id = tokenId(token);
  await prisma.$transaction([
    prisma.throttle.deleteMany({ where: { key } }),
    prisma.device.create({ data: { id, label } }),
    logActivity(prisma, { id: null, name: label }, { action: "create", entity: "devices", entityId: id, summary: `Mendaftarkan perangkat "${label}"` }),
  ]);
  return { deviceToken: token };
}

export async function deviceFromToken(token: string) {
  if (!token) return null;
  const d = await prisma.device.findUnique({ where: { id: tokenId(token) } });
  if (!d || d.revokedAt) return null;
  if (Date.now() - d.lastSeenAt.getTime() > TOUCH_MS) {
    await prisma.device.updateMany({ where: { id: d.id }, data: { lastSeenAt: new Date() } });
  }
  return d;
}

export function listDevices() {
  return prisma.device.findMany({
    where: { revokedAt: null },
    select: { id: true, label: true, isShop: true, createdAt: true, lastSeenAt: true },
    orderBy: { lastSeenAt: "desc" },
  });
}

/** Perangkat kedai: absen tanpa GPS, dan terkunci otomatis saat didiamkan. */
export async function setDeviceKind(id: string, isShop: unknown, actor: Actor) {
  if (typeof isShop !== "boolean") throw badRequest("Pilih jenis perangkat.");
  const { count } = await prisma.device.updateMany({ where: { id, revokedAt: null }, data: { isShop } });
  if (!count) throw notFound("Perangkat tidak ditemukan.");
  const d = await prisma.device.findUniqueOrThrow({ where: { id } });
  await logActivity(prisma, actor, { action: "update", entity: "devices", entityId: id, summary: `Menandai "${d.label}" sebagai ${isShop ? "perangkat kedai" : "HP pribadi"}` });
}

export async function revokeDevice(id: string, actor: Actor) {
  const d = await prisma.device.findUnique({ where: { id } });
  if (!d || d.revokedAt) throw notFound("Perangkat tidak ditemukan.");
  await prisma.$transaction([
    prisma.device.update({ where: { id }, data: { revokedAt: new Date() } }),
    prisma.session.deleteMany({ where: { deviceId: id } }),
    logActivity(prisma, actor, { action: "delete", entity: "devices", entityId: id, summary: `Mencabut akses perangkat "${d.label}"` }),
  ]);
}
