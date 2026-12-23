// Menghapus data secara permanen, dengan dua cakupan:
// - resetRecords: catatan harian saja. Akun, tugas, resep, pelanggan, dan pengaturan tetap ada.
// - resetAll: semuanya. Yang tersisa admin yang menjalankan, perangkat dan sesinya, dan satu catatan riwayat.

import { Prisma, type Staff } from "@prisma/client";
import prisma from "../prismaClient";
import { logActivity } from "../lib/activity";
import { addDays } from "../engine/rules";
import { HttpError, badRequest } from "../lib/httpError";
import { tokenId } from "../lib/secret";
import { checkPin } from "./authService";
import { tableOf, tablesInOrder } from "./backupService";

/** Sama dengan kalimat di frontend/src/pages/HapusData.tsx. */
const ALL_PHRASE = "HAPUS SEMUA";
const RECORDS_PHRASE = "HAPUS CATATAN";
/** Catatan harian. Tabel baru wajib masuk ke salah satu daftar ini; dijaga oleh tes. */
export const RECORD_TABLES = [
  "Attendance", "Rest", "Run", "Tick", "Cash", "Handover", "HandoverRead", "StockCount", "PrepLog", "SupplyEntry", "WalletEntry",
  "Purchase", "Report", "Photo", "PatrolCheck", "Refill", "Calibration", "MaintenanceLog", "Event", "EventRead",
];
export const KEPT_TABLES = [
  "Staff", "Device", "Session", "Throttle", "Setting", "ActivityLog", "Task", "DayNote", "StockItem", "Supplier", "Doc", "DocLog", "BeanNote", "CoffeeLine", "Maintenance", "Customer",
];
/** Kunci bersama hapus dan pulihkan, supaya keduanya tidak pernah berjalan bersamaan. */
export const RESET_LOCK = 20261223;
const BACKUP_MINUTES = 30;

type Body = { phrase?: unknown; pin?: unknown };
async function confirm(admin: Staff, phrase: string, body: Body) {
  if (body.phrase !== phrase) throw badRequest(`Ketik ${phrase} untuk melanjutkan.`);
  const backup = await prisma.activityLog.findFirst({
    where: { actorId: admin.id, action: "export", entity: "backup", createdAt: { gte: new Date(Date.now() - BACKUP_MINUTES * 60_000) } },
  });
  if (!backup) throw badRequest(`Unduh cadangan dulu. Cadangan berlaku ${BACKUP_MINUTES} menit untuk penghapusan.`);
  // Bukan 401, supaya salah ketik tidak mengeluarkan admin dari aplikasi.
  if (typeof body.pin !== "string" || !(await checkPin(admin.id, body.pin))) throw badRequest("PIN salah.");
}

/** Bergiliran: dua admin yang menghapus bersamaan tidak boleh saling menghapus sampai tidak ada admin tersisa. */
async function takeTurn(tx: Prisma.TransactionClient, admin: Staff) {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(${RESET_LOCK})`;
  if (!(await tx.staff.count({ where: { id: admin.id, active: true, level: "admin" } }))) throw new HttpError(409, "Data baru saja dihapus oleh admin lain.");
}
const TX = { isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted, maxWait: 10_000, timeout: 60_000 };

export async function resetRecords(admin: Staff, body: Body) {
  await confirm(admin, RECORDS_PHRASE, body);
  await prisma.$transaction(async (tx) => {
    await takeTurn(tx, admin);
    // Jadwal dihitung dari catatan pengerjaannya. Posisinya dipindah ke jadwal, supaya yang sudah selesai tidak ditagih lagi.
    for (const m of await tx.maintenance.findMany({ include: { logs: { where: { cancelled: false }, orderBy: { due: "desc" }, take: 1 } } })) {
      if (!m.logs.length) continue;
      const next = addDays(m.logs[0].due, 1);
      if (!m.every) await tx.maintenance.update({ where: { id: m.id }, data: { active: false } });
      else if (next > m.since) await tx.maintenance.update({ where: { id: m.id }, data: { since: next } });
    }
    for (const t of tablesInOrder().reverse()) if (RECORD_TABLES.includes(t)) await tableOf(tx, t).deleteMany();
    await tx.photo.deleteMany(); // setelah belanja dan laporan yang merujuknya
    await logActivity(tx, admin, { action: "delete", entity: "records", summary: "Menghapus catatan harian" });
  }, TX);
}

export async function resetAll(admin: Staff, deviceId: string, token: string, body: Body) {
  await confirm(admin, ALL_PHRASE, body);
  // Semua terhapus atau tidak sama sekali. Lewat model Prisma, supaya selalu di skema database yang benar.
  await prisma.$transaction(async (tx) => {
    await takeTurn(tx, admin);
    // Anak lebih dulu. Foto setelah belanja dan laporan yang merujuknya.
    for (const t of tablesInOrder().reverse()) if (t !== "Staff") await tableOf(tx, t).deleteMany();
    await tx.photo.deleteMany();
    await tx.throttle.deleteMany();
    await tx.session.deleteMany({ where: { id: { not: tokenId(token) } } });
    await tx.device.deleteMany({ where: { id: { not: deviceId } } });
    await tx.staff.deleteMany({ where: { id: { not: admin.id } } });
    await logActivity(tx, admin, { action: "delete", entity: "all", summary: "Menghapus semua data" });
  }, TX);
}
