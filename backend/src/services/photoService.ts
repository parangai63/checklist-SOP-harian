// Satu-satunya pintu penyimpanan foto. Sekarang di PostgreSQL; pindah ke penyedia lain cukup mengubah berkas ini.

import type { Prisma, Staff } from "@prisma/client";
import prisma from "../prismaClient";
import { badRequest, notFound } from "../lib/httpError";

const MAX_BYTES = 600 * 1024; // perangkat sudah mengecilkan foto sebelum dikirim

/** Foto dari isian (base64 JPEG). Kosong = tanpa foto. */
export function readPhoto(v: unknown): Buffer | null {
  if (v === undefined || v === null || v === "") return null;
  if (typeof v !== "string" || !/^[A-Za-z0-9+/]+=*$/.test(v)) throw badRequest("Foto tidak terbaca. Ambil ulang fotonya.");
  const data = Buffer.from(v, "base64");
  if (data.length > MAX_BYTES) throw badRequest("Foto terlalu besar. Ambil ulang fotonya.");
  if (data.length < 4 || data[0] !== 0xff || data[1] !== 0xd8 || data[2] !== 0xff) throw badRequest("Foto harus berformat JPEG.");
  return data;
}

export async function savePhoto(tx: Prisma.TransactionClient, data: Buffer | null, staff: Staff) {
  return data && (await tx.photo.create({ data: { data, staffId: staff.id }, select: { id: true } })).id;
}

export async function getPhoto(id: string) {
  const p = await prisma.photo.findUnique({ where: { id } });
  if (!p) throw notFound("Foto tidak ditemukan.");
  return p.data;
}
