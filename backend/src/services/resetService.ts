// Menghapus semua data secara permanen. Yang tersisa: admin yang menjalankan, perangkat dan sesinya, dan satu catatan riwayat.

import { Prisma, type Staff } from "@prisma/client";
import prisma from "../prismaClient";
import { logActivity } from "../lib/activity";
import { HttpError, badRequest } from "../lib/httpError";
import { tokenId } from "../lib/secret";
import { checkPin } from "./authService";
import { tableOf, tablesInOrder } from "./backupService";

/** Sama dengan RESET_PHRASE di frontend/src/pages/HapusData.tsx. */
export const RESET_PHRASE = "HAPUS SEMUA";
/** Kunci bersama hapus dan pulihkan, supaya keduanya tidak pernah berjalan bersamaan. */
export const RESET_LOCK = 20261223;
const BACKUP_MINUTES = 30;

export async function resetAll(admin: Staff, deviceId: string, token: string, body: { phrase?: unknown; pin?: unknown }) {
  if (body.phrase !== RESET_PHRASE) throw badRequest(`Ketik ${RESET_PHRASE} untuk melanjutkan.`);
  const backup = await prisma.activityLog.findFirst({
    where: { actorId: admin.id, action: "export", entity: "backup", createdAt: { gte: new Date(Date.now() - BACKUP_MINUTES * 60_000) } },
  });
  if (!backup) throw badRequest(`Unduh cadangan dulu. Cadangan berlaku ${BACKUP_MINUTES} menit untuk penghapusan.`);
  // Bukan 401, supaya salah ketik tidak mengeluarkan admin dari aplikasi.
  if (typeof body.pin !== "string" || !(await checkPin(admin.id, body.pin))) throw badRequest("PIN salah.");

  // Semua terhapus atau tidak sama sekali. Lewat model Prisma, supaya selalu di skema database yang benar.
  await prisma.$transaction(async (tx) => {
    // Bergiliran: dua admin yang menghapus bersamaan tidak boleh saling menghapus sampai tidak ada admin tersisa.
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(${RESET_LOCK})`;
    if (!(await tx.staff.count({ where: { id: admin.id, active: true, level: "admin" } }))) throw new HttpError(409, "Data baru saja dihapus oleh admin lain.");
    // Anak lebih dulu. Foto setelah belanja dan laporan yang merujuknya.
    for (const t of tablesInOrder().reverse()) if (t !== "Staff") await tableOf(tx, t).deleteMany();
    await tx.photo.deleteMany();
    await tx.throttle.deleteMany();
    await tx.session.deleteMany({ where: { id: { not: tokenId(token) } } });
    await tx.device.deleteMany({ where: { id: { not: deviceId } } });
    await tx.staff.deleteMany({ where: { id: { not: admin.id } } });
    await logActivity(tx, admin, { action: "delete", entity: "all", summary: "Menghapus semua data" });
  }, { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted, maxWait: 10_000, timeout: 60_000 });
}
