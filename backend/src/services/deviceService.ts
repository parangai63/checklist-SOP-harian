// Perangkat dicatat otomatis saat staf pertama kali berhasil masuk di sana.

import prisma from "../prismaClient";
import { badRequest, notFound } from "../lib/httpError";
import { type Actor, logActivity } from "../lib/activity";
import { newToken, tokenId } from "../lib/secret";

const TOUCH_MS = 10 * 60_000;

/** Nama awal supaya admin mengenali perangkat di daftar. */
function deviceKindName(userAgent: string) {
  if (/iPad/.test(userAgent)) return "iPad";
  if (/iPhone/.test(userAgent)) return "iPhone";
  if (/Android/.test(userAgent)) return /Mobile/.test(userAgent) ? "HP Android" : "Tablet Android";
  return "Komputer";
}

/** Hanya dipanggil setelah PIN benar, jadi orang luar tidak bisa memenuhi daftar perangkat. */
export async function addDevice(staff: { id: string; name: string }, userAgent: string) {
  const token = newToken();
  const id = tokenId(token);
  const label = `${deviceKindName(userAgent)}, ${staff.name}`;
  const [device] = await prisma.$transaction([
    prisma.device.create({ data: { id, label } }),
    logActivity(prisma, staff, { action: "create", entity: "devices", entityId: id, summary: `Masuk pertama kali di perangkat "${label}"` }),
  ]);
  return { device, token };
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
