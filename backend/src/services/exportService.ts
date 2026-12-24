// Unduhan Excel per bagian: absensi, kasir, belanja dan dompet, waste dan barang rusak, dan supplier.
// Hanya level head dan admin. Head pengganti tetap melihat di layar, tapi tidak mengunduh. Setiap unduhan tercatat di riwayat.

import type { Staff } from "@prisma/client";
import prisma from "../prismaClient";
import type { Purchase as CashPurchase } from "../engine/cash";
import { REPORT_TYPES, WASTE_KINDS, WASTE_REASONS, beanGrams } from "../engine/report";
import { AREAS, SHIFTS, addDays, bizDate, hhmm, isDate, minOn, type Shift } from "../engine/rules";
import { soldBetween, sortEntries, type Quantities } from "../engine/stock";
import { makeXlsx, type Column, type Sheet } from "../engine/xlsx";
import { HttpError, badRequest } from "../lib/httpError";
import { logActivity } from "../lib/activity";
import { monthReport } from "./attendanceService";
import { SUPPLY_LABEL, entriesOf, findSupplier, itemsOf } from "./supplyService";

const MAX_DAYS = 366;
const ALIVE = { cancelled: false };
const PURCHASE_STATUS = { waiting: "Menunggu", approved: "Disetujui", rejected: "Ditolak" } as const;

const text = (title: string, width = 16): Column => ({ title, width });
const money = (title: string, total = true): Column => ({ title, width: 15, type: "money", total });
const number = (title: string, total = false): Column => ({ title, width: 11, type: "number", total });
const PERIOD: Column[] = [{ title: "Dari", width: 12, type: "date" }, { title: "Sampai", width: 12, type: "date" }];
const DATE: Column = { title: "Tanggal", width: 12, type: "date" };

const time = (x: { bizDate: string; at: Date }) => hhmm(minOn(x.bizDate, x.at));
const shift = (s: string) => SHIFTS[s as Shift] ?? s;
const total = (l: { amount: number }[]) => l.reduce((n, x) => n + x.amount, 0);

function allow(staff: Staff) {
  if (staff.level !== "admin" && staff.level !== "head") throw new HttpError(403, "Hanya head atau admin yang bisa mengunduh Excel.");
}
function monthOf(v: unknown) {
  if (typeof v !== "string" || !isDate(`${v}-01`)) throw badRequest("Bulan tidak dikenal.");
  return v;
}
async function send(staff: Staff, entity: string, what: string, sheets: Sheet[]) {
  const file = makeXlsx(sheets);
  await logActivity(prisma, staff, { action: "export", entity, summary: `Mengunduh Excel ${what}` });
  return file;
}

/** Isinya sama dengan layar Absensi: per bulan atau siklus gaji, semua staf atau satu orang. Hanya hari dan jam, tanpa rupiah. */
export async function exportAttendance(staff: Staff, q: { month?: unknown; staffId?: unknown; cycle?: unknown }) {
  allow(staff);
  const { from, to, summary, rows } = await monthReport(staff, { ...q, month: monthOf(q.month) });
  const hours = (minutes: number) => Math.round((minutes / 60) * 100) / 100;
  const who = q.staffId ? ` (${summary[0]?.name ?? "satu staf"})` : "";
  return send(staff, "attendances", `absensi ${from} sampai ${to}${who}`, [
    {
      name: "Rekap",
      columns: [...PERIOD, text("Nama", 20), number("Hari kerja"), number("Total jam", true), { ...number("Total menit", true), width: 13 }, number("Telat", true), { ...number("Belum ada jam keluar", true), width: 22 }, { ...number("Lokasi belum dikonfirmasi", true), width: 25 }],
      rows: summary.map((s) => [from, to, s.name, s.days, hours(s.minutes), s.minutes, s.late, s.open, s.check]),
    },
    {
      name: "Rincian",
      columns: [DATE, text("Nama", 20), text("Jam kerja", 20), text("Posisi", 22), text("Masuk", 9), text("Keluar", 9), number("Jam", true), number("Menit", true), text("Telat", 8), text("Keterangan", 40), text("Konfirmasi lokasi", 26), text("Alasan perbaikan", 36)],
      rows: [...rows].reverse().map((a) => [
        a.bizDate, a.name, a.job, a.position, a.clockIn, a.clockOut, a.minutes === null ? null : hours(a.minutes), a.minutes, a.late ? "Ya" : "Tidak",
        [a.autoOut && "Keluar otomatis", a.forgotOut && "Lupa absen keluar", !a.clockOut && !a.forgotOut && "Belum keluar", a.extend === "ok" && "Lanjut sore"].filter(Boolean).join(", "),
        a.needsCheck ? "Belum dikonfirmasi" : a.checkedBy ? `Dikonfirmasi ${a.checkedBy}` : "", a.fixNote,
      ]),
    },
  ]);
}

export async function exportCash(staff: Staff, q: { month?: unknown }) {
  allow(staff);
  const month = monthOf(q.month);
  const runs = await prisma.run.findMany({
    where: { area: "ksr", status: { in: ["submitted", "approved"] }, bizDate: { startsWith: month }, cash: { isNot: null } },
    include: { cash: true }, orderBy: [{ bizDate: "asc" }, { shift: "asc" }, { submittedAt: "asc" }],
  });
  const rows = (stage: string) => runs.filter((r) => r.stage === stage).map((r) => ({ r, c: r.cash!, bought: r.cash!.purchases as CashPurchase[] }));
  const base = (r: (typeof runs)[number]) => [r.bizDate, shift(r.shift), r.ownerName, r.status === "approved" ? "Disetujui" : "Menunggu approval"];
  const BASE = [DATE, text("Shift", 9), text("Petugas"), text("Status", 19)];
  const REVIEW = [text("Catatan", 36), text("Selisih ditinjau oleh", 20), text("Catatan tinjauan", 30)];
  return send(staff, "cash", `laporan kasir ${month}`, [
    {
      name: "Tutup kasir",
      columns: [...BASE, money("Modal", false), money("Kas fisik", false), money("Tunai"), money("EDC"), money("QRIS"), money("Compliment"), money("Tagihan"), money("Pembelian laci"), money("Setoran tunai"), money("Selisih"), ...REVIEW],
      rows: rows("tk").map(({ r, c, bought }) => [
        ...base(r), c.float, c.counted, c.tunai, c.edc, c.qris, c.compliment, c.tagihan, total(bought), c.counted === null ? null : c.counted - c.float, c.diff, c.note, c.reviewedBy, c.reviewNote,
      ]),
    },
    {
      name: "Buka kasir", columns: [...BASE, money("Modal", false), money("Kas fisik", false), money("Selisih"), ...REVIEW],
      rows: rows("bk").map(({ r, c }) => [...base(r), c.float, c.counted, c.diff, c.note, c.reviewedBy, c.reviewNote]),
    },
    {
      name: "Pembelian laci", columns: [DATE, text("Shift", 9), text("Petugas"), text("Barang", 30), money("Nominal")],
      rows: rows("tk").flatMap(({ r, bought }) => bought.map((p) => [r.bizDate, shift(r.shift), r.ownerName, p.name, p.amount])),
    },
  ]);
}

/** Belanja dari dompet saja. Pembelian dari laci kasir ada di Excel kasir, supaya tidak terhitung dua kali. */
export async function exportPurchases(staff: Staff, q: { month?: unknown }) {
  allow(staff);
  const month = monthOf(q.month);
  const before = { ...ALIVE, bizDate: { lt: `${month}-01` } };
  const inMonth = { where: { ...ALIVE, bizDate: { startsWith: month } }, orderBy: { at: "asc" } } as const;
  const [purchases, wallet, oldIn, oldOut] = await prisma.$transaction([
    prisma.purchase.findMany(inMonth), prisma.walletEntry.findMany(inMonth),
    prisma.walletEntry.aggregate({ where: before, _sum: { amount: true } }), prisma.purchase.aggregate({ where: { ...before, status: { not: "rejected" } }, _sum: { amount: true } }),
  ]);
  const start = (oldIn._sum.amount ?? 0) - (oldOut._sum.amount ?? 0);
  const filled = total(wallet.filter((w) => w.amount > 0));
  const taken = -total(wallet.filter((w) => w.amount < 0));
  const spent = total(purchases.filter((p) => p.status !== "rejected"));
  return send(staff, "purchases", `belanja dan dompet ${month}`, [
    {
      name: "Belanja",
      columns: [DATE, text("Jam", 8), text("Shift", 9), text("Barang", 30), money("Nominal", false), money("Memotong dompet"), text("Status", 12), text("Dicatat oleh"), text("Catatan", 36), text("Ada foto nota", 14), text("Dinilai oleh"), text("Catatan penilaian", 30)],
      rows: purchases.map((p) => [
        p.bizDate, time(p), shift(p.shift), p.item, p.amount, p.status === "rejected" ? 0 : p.amount, PURCHASE_STATUS[p.status], p.staffName, p.note, p.photoId ? "Ya" : "Tidak", p.reviewedBy, p.reviewNote,
      ]),
    },
    {
      name: "Isi dan ambil dompet", columns: [DATE, text("Jam", 8), money("Masuk"), money("Diambil"), text("Dicatat oleh"), text("Catatan", 36)],
      rows: wallet.map((w) => [w.bizDate, time(w), w.amount > 0 ? w.amount : null, w.amount < 0 ? -w.amount : null, w.staffName, w.note]),
    },
    {
      name: "Ringkasan dompet", columns: [text("Keterangan", 34), money("Rupiah", false)],
      rows: [["Saldo awal bulan", start], ["Uang masuk", filled], ["Uang diambil", -taken], ["Belanja yang tidak ditolak", -spent], [month === bizDate(new Date()).slice(0, 7) ? "Saldo sampai hari ini" : "Saldo akhir bulan", start + filled - taken - spent]],
    },
  ]);
}

export async function exportWaste(staff: Staff, q: { month?: unknown }) {
  allow(staff);
  const month = monthOf(q.month);
  const reports = await prisma.report.findMany({ where: { ...ALIVE, bizDate: { startsWith: month }, type: { in: ["ws", "rs"] } }, orderBy: { at: "asc" } });
  return send(staff, "reports", `waste dan barang rusak ${month}`, [
    {
      name: "Waste",
      columns: [DATE, text("Jam", 8), text("Shift", 9), text("Jenis", 20), text("Barang", 28), number("Jumlah"), text("Satuan", 10), { ...number("Beans terpakai (g)", true), width: 19 }, text("Alasan", 14), text("Dicatat oleh"), text("Catatan", 36)],
      rows: reports.filter((r) => r.type === "ws").map((r) => [
        r.bizDate, time(r), shift(r.shift), WASTE_KINDS[r.kind as keyof typeof WASTE_KINDS] ?? r.kind, r.item, r.qty, r.unit, beanGrams(r.kind, r.qty) || null, r.reason === "kal" ? "Kalibrasi" : WASTE_REASONS[r.reason] ?? r.reason, r.staffName, r.note,
      ]),
    },
    {
      name: REPORT_TYPES.rs,
      columns: [DATE, text("Jam", 8), text("Shift", 9), text("Barang", 28), number("Jumlah", true), text("Area", 16), text("Dicatat oleh"), text("Catatan", 36), text("Ada foto", 10)],
      rows: reports.filter((r) => r.type === "rs").map((r) => [r.bizDate, time(r), shift(r.shift), r.item, r.qty, AREAS[r.area] ?? "", r.staffName, r.note, r.photoId ? "Ya" : "Tidak"]),
    },
  ]);
}

export async function exportSupply(staff: Staff, id: string, q: { from?: unknown; to?: unknown }) {
  allow(staff);
  const { from, to } = q;
  if (!isDate(from) || !isDate(to) || from > to || to > bizDate(new Date())) throw badRequest("Rentang tanggal belum benar.");
  if (addDays(from, MAX_DAYS) <= to) throw badRequest("Rentang tanggal paling panjang satu tahun.");
  const s = await findSupplier(id);
  const entries = await entriesOf(id);
  const items = itemsOf(s);
  const name = (i: string) => items.find((x) => x.id === i)?.name ?? "Barang lama";
  const rank = (i: string) => { const n = items.findIndex((x) => x.id === i); return n < 0 ? items.length : n; };
  const price = (i: string) => items.find((x) => x.id === i)?.price ?? s.price ?? null;
  const { lines, mismatches, pairs } = soldBetween(entries, from, to);
  return send(staff, "suppliers", `supplier ${s.label} ${from} sampai ${to}`, [
    {
      name: "Terjual dan tagihan",
      columns: [...PERIOD, text("Supplier", 20), text("Jenis", 24), number("Masuk", true), number("Return", true), number("Terjual", true), { ...money("Harga saat diunduh", false), width: 20 }, money("Tagihan"), text("Keterangan", 40)],
      rows: Object.entries(lines).sort(([a], [b]) => rank(a) - rank(b)).map(([i, l]) => {
        const p = price(i);
        const why = !pairs ? "Belum ada dua hitungan sisa berurutan" : l.sold && p === null ? "Harga belum diisi" : mismatches.some((m) => m.item === i) ? "Ada hitungan tidak cocok" : "";
        return [from, to, s.name, name(i), l.in, l.returned, pairs ? l.sold : null, p, pairs && p !== null ? l.sold * p : null, why];
      }),
    },
    {
      name: "Riwayat", columns: [DATE, text("Jam", 8), text("Kejadian", 20), text("Jenis", 24), number("Jumlah"), text("Batch"), text("Catatan", 36), text("Dicatat oleh"), text("Sumber", 13)],
      rows: sortEntries(entries.filter((e) => e.bizDate >= from && e.bizDate <= to)).flatMap((e) =>
        Object.entries(e.quantities as Quantities).sort(([a], [b]) => rank(a) - rank(b)).map(([i, n]) => [e.bizDate, time(e), SUPPLY_LABEL[e.type], name(i), n, e.batch, e.note, e.staffName, e.source === "cash" ? "Tutup kasir" : "Manual"])),
    },
    ...(mismatches.length ? [{ name: "Hitungan tidak cocok", columns: [DATE, text("Jenis", 24), number("Lebih"), text("Keterangan", 44)], rows: mismatches.map((m) => [m.bizDate, name(m.item), m.extra, "Mungkin ada restok yang belum dicatat"]) }] : []),
  ]);
}
