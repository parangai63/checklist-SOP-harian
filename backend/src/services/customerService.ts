// Pelanggan loyal. Ini data pribadi: nomor HP disamarkan untuk staf, isi riwayat tidak menyimpan nilainya,
// dan data yang dihapus benar-benar dikosongkan.

import type { Customer, Prisma, Staff } from "@prisma/client";
import prisma from "../prismaClient";
import { CUSTOMER_SOURCES, birthdayIn, cleanPhone, maskPhone } from "../engine/event";
import { bizDate, isDate } from "../engine/rules";
import { badRequest, conflict, notFound } from "../lib/httpError";
import { logActivity } from "../lib/activity";
import { text } from "../lib/validate";
import { isReviewer, requireDuty, requireReviewer } from "./attendanceService";

type Body = Record<string, unknown>;

/** Staf hanya membuka data pelanggan saat bertugas. */
async function access(staff: Staff) {
  const reviewer = await isReviewer(staff);
  if (!reviewer) await requireDuty(staff.id);
  return reviewer;
}

export async function customerPage(staff: Staff) {
  const reviewer = await access(staff);
  const today = bizDate(new Date());
  const rows = await prisma.customer.findMany({ where: { cancelled: false }, orderBy: { name: "asc" } });
  return {
    reviewer, sources: Object.entries(CUSTOMER_SOURCES).map(([id, label]) => ({ id, label })),
    list: rows.map((c) => ({
      id: c.id, name: c.name, phone: reviewer ? c.phone : maskPhone(c.phone), birthday: c.birthday, birthdayIn: birthdayIn(c.birthday, today), favorite: c.favorite, preference: c.preference, allergy: c.allergy,
      source: c.source, sourceLabel: CUSTOMER_SOURCES[c.source as keyof typeof CUSTOMER_SOURCES] ?? "", note: c.note, since: c.bizDate, by: c.staffName, version: c.version,
    })),
  };
}

const FIELDS = { name: "nama", phone: "nomor HP", birthday: "ulang tahun", favorite: "favorit", preference: "preferensi", allergy: "alergi", source: "sumber", note: "catatan" } as const;
const lock = (tx: Prisma.TransactionClient) => tx.$executeRaw`SELECT pg_advisory_xact_lock(4200, 10)`;

async function read(tx: Prisma.TransactionClient, b: Body, old?: Customer) {
  // Nomor yang tidak diketik ulang (karena disamarkan) tetap memakai yang lama.
  const phone = old && !b.phone ? old.phone : cleanPhone(b.phone);
  if (!phone) throw badRequest("Nomor HP belum benar. Contoh: 081234567890.");
  const birthday = typeof b.birthday === "string" ? b.birthday : "";
  if (birthday && !isDate(`2000-${birthday}`)) throw badRequest("Tanggal ulang tahun belum benar.");
  if (b.source && !Object.hasOwn(CUSTOMER_SOURCES, String(b.source))) throw badRequest("Pilih sumber yang ada di daftar.");
  const data = {
    name: text(b.name, 60, "Nama pelanggan"), phone, birthday, favorite: text(b.favorite, 80), preference: text(b.preference, 80), allergy: text(b.allergy, 100), source: String(b.source ?? ""), note: text(b.note, 300),
  };
  const twin = await tx.customer.findFirst({ where: { phone, cancelled: false, ...(old ? { NOT: { id: old.id } } : {}) } });
  if (twin) throw conflict(`Nomor ini sudah terdaftar atas nama ${twin.name}. Cari namanya di daftar, lalu ubah di sana.`);
  return data;
}

export async function createCustomer(staff: Staff, b: Body) {
  await access(staff);
  if (b.consent !== true) throw badRequest("Pastikan dulu pelanggan setuju datanya disimpan.");
  const now = new Date();
  await prisma.$transaction(async (tx) => {
    await lock(tx);
    const c = await tx.customer.create({ data: { ...(await read(tx, b)), consentAt: now, bizDate: bizDate(now), staffId: staff.id, staffName: staff.name } });
    await logActivity(tx, staff, { action: "create", entity: "customers", entityId: c.id, summary: "Menambah pelanggan loyal" });
  });
}

export async function updateCustomer(staff: Staff, id: string, b: Body) {
  await access(staff);
  await prisma.$transaction(async (tx) => {
    await lock(tx);
    const old = await tx.customer.findUnique({ where: { id } });
    if (!old || old.cancelled) throw notFound("Pelanggan ini tidak ditemukan.");
    if (old.version !== b.version) throw conflict("Data pelanggan ini baru saja diubah orang lain. Muat ulang lalu coba lagi.");
    const data = await read(tx, b, old);
    const changed = (Object.keys(FIELDS) as (keyof typeof FIELDS)[]).filter((k) => old[k] !== data[k]);
    if (!changed.length) return;
    await tx.customer.update({ where: { id }, data: { ...data, version: { increment: 1 } } });
    await logActivity(tx, staff, { action: "update", entity: "customers", entityId: id, summary: `Mengubah data pelanggan: ${changed.map((k) => FIELDS[k]).join(", ")}` });
  });
}

export async function removeCustomer(staff: Staff, id: string) {
  await requireReviewer(staff);
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.customer.updateMany({
      where: { id, cancelled: false }, data: { name: "", phone: "", birthday: "", favorite: "", preference: "", allergy: "", source: "", note: "", cancelled: true, version: { increment: 1 } },
    });
    if (!count) throw notFound("Pelanggan ini tidak ditemukan.");
    await logActivity(tx, staff, { action: "delete", entity: "customers", entityId: id, summary: "Menghapus data pelanggan" });
  });
}
