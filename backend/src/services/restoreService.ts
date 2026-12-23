// Memulihkan cadangan dari website. Hanya saat aplikasi kosong, jadi tidak pernah menimpa catatan.
// Akun admin yang memulihkan tetap memakai PIN dan sesinya sendiri.

import { Prisma, type Staff } from "@prisma/client";
import prisma from "../prismaClient";
import { logActivity } from "../lib/activity";
import { HttpError, badRequest, conflict } from "../lib/httpError";
import { checkPin } from "./authService";
import { type Backup, assertKnownTables, insertTables, readBackup, tableOf, tablesInOrder } from "./backupService";
import { RESET_LOCK } from "./resetService";

const NO_PIN = "belum-ada-pin"; // tidak pernah cocok dengan PIN apa pun

function parse(file: unknown): Backup {
  if (!Buffer.isBuffer(file) || !file.length) throw badRequest("Pilih berkas cadangan dulu.");
  try {
    const b = readBackup(file);
    assertKnownTables(b);
    return b;
  } catch (e) {
    throw badRequest((e as Error).message);
  }
}

export async function restoreOnline(admin: Staff, file: unknown, pin: unknown) {
  const b = parse(file);
  if (typeof pin !== "string" || !(await checkPin(admin.id, pin))) throw badRequest("PIN salah.");

  const own = b.tables.Staff.find((s) => s.id === admin.id);
  const others = b.tables.Staff.filter((s) => s !== own).map((s) => ({ ...s, pinHash: NO_PIN, mustChangePin: true }));
  try {
    await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(${RESET_LOCK})`;
      if (!(await tx.staff.count({ where: { id: admin.id, active: true, level: "admin" } }))) throw conflict("Akun ini sudah berubah. Masuk lagi lalu coba ulang.");
      const filled = (await tx.staff.count({ where: { id: { not: admin.id } } })) > 0;
      for (const t of tablesInOrder()) {
        if (filled || (t !== "Staff" && t !== "ActivityLog" && (await tableOf(tx, t).count()))) {
          throw conflict("Aplikasi masih berisi data. Hapus semua data dulu, lalu pulihkan cadangannya.");
        }
      }
      if (own) await tx.staff.update({ where: { id: admin.id }, data: { name: String(own.name), canSubHead: own.canSubHead === true, learnAll: own.learnAll === true } });
      await insertTables(tx, { ...b.tables, Staff: others });
      await logActivity(tx, admin, { action: "import", entity: "backup", summary: `Memulihkan cadangan ${b.madeAt}` });
    }, { maxWait: 10_000, timeout: 60_000 });
  } catch (e) {
    if (e instanceof HttpError) throw e;
    // Isi berkas tidak cocok dengan tabel: salah kolom, salah jenis, atau rujukannya hilang.
    if (e instanceof Prisma.PrismaClientValidationError || (e instanceof Prisma.PrismaClientKnownRequestError && /^P20/.test(e.code) && e.code !== "P2024" && e.code !== "P2028")) {
      console.error(e);
      throw badRequest("Isi berkas ini tidak cocok dengan aplikasi. Tidak ada data yang diubah.");
    }
    throw e;
  }
  return { madeAt: b.madeAt, rows: Object.values(b.tables).reduce((n, l) => n + l.length, 0), staff: others.filter((s) => (s as { active?: unknown }).active !== false).length };
}
