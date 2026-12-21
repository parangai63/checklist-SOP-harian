import type { Cash, Prisma, Run, Staff } from "@prisma/client";
import prisma from "../prismaClient";
import { cashDiff, type CashForm, type Purchase } from "../engine/cash";
import { SHIFTS, STAGES, addDays, bizDate, isDate, type Shift, type Stage } from "../engine/rules";
import { HttpError, badRequest, conflict } from "../lib/httpError";
import { type Changes, logActivity } from "../lib/activity";
import { text } from "../lib/validate";
import { requireReviewer } from "./attendanceService";

type Db = Prisma.TransactionClient;
const MAX = 100_000_000; // per isian; jumlah terburuknya masih muat di kolom integer

export const asForm = (c: Cash) => c as unknown as CashForm;

export const toPublicCash = (c: Cash) => ({
  ...asForm(c), runId: undefined, diff: c.diff, reviewedBy: c.reviewedBy, reviewNote: c.reviewNote, version: c.version,
});

function money(v: unknown, label: string): number | null {
  if (v === null || v === undefined || v === "") return null;
  if (!Number.isInteger(v) || (v as number) < 0 || (v as number) > MAX) throw badRequest(`${label} harus angka bulat rupiah.`);
  return v as number;
}
const oneOf = (v: unknown, list: string[]) => (typeof v === "string" && list.includes(v) ? v : null);

function readForm(b: Record<string, unknown>, stage: string, float: number, supplyIds: string[]): CashForm {
  const base: CashForm = {
    float, counted: money(b.counted, "Kas fisik"), tunai: null, edc: null, qris: null, compliment: null, tagihan: null, purchases: [], supplies: {},
    change: oneOf(b.change, ["ok", "tukar"]), battery: null, note: text(b.note, 300),
  };
  if (stage === "bk") return { ...base, battery: oneOf(b.battery, ["ok", "cas"]) };
  const purchases = Array.isArray(b.purchases) ? b.purchases : [];
  if (purchases.length > 20) throw badRequest("Pembelian maksimal 20 baris.");
  const supplies: Record<string, number> = {};
  for (const id of supplyIds) {
    const n = (b.supplies as Record<string, unknown> | undefined)?.[id];
    if (n === undefined || n === null || n === "") continue;
    if (!Number.isInteger(n) || (n as number) < 0 || (n as number) > 9999) throw badRequest("Sisa stok harus angka bulat.");
    supplies[id] = n as number;
  }
  return {
    ...base, tunai: money(b.tunai, "Tunai"), edc: money(b.edc, "EDC"), qris: money(b.qris, "QRIS"), compliment: money(b.compliment, "Compliment"), tagihan: money(b.tagihan, "Tagihan"),
    purchases: purchases.map((p): Purchase => {
      const amount = money((p as Purchase)?.amount, "Nominal pembelian");
      if (!amount) throw badRequest("Nominal pembelian wajib diisi.");
      return { name: text((p as Purchase).name, 40, "Nama pembelian"), amount };
    }),
    supplies,
  };
}

const LABEL: [keyof CashForm, string][] = [
  ["counted", "Kas fisik"], ["tunai", "Tunai"], ["edc", "EDC"], ["qris", "QRIS"], ["compliment", "Compliment"], ["tagihan", "Tagihan"], ["note", "Catatan"],
];

/** Dipanggil dari dalam transaksi yang sudah mengunci run. */
export async function saveCash(tx: Db, r: Run & { cash: Cash | null }, staff: Staff, body: Record<string, unknown>, floatNow: number, supplyIds: string[]) {
  const old = r.cash;
  if ((old?.version ?? 0) !== body.version) throw conflict("Isian kasir ini baru saja berubah di perangkat lain. Muat ulang lalu isi lagi.");
  const form = readForm(body, r.stage, old?.float ?? floatNow, supplyIds);
  const diff = cashDiff(r.stage, form);
  const data = {
    ...form, purchases: form.purchases as Prisma.InputJsonArray, supplies: form.supplies, diff,
    // Tinjauan hanya berlaku untuk angka yang ditinjau.
    ...(old && old.diff !== diff ? { reviewedBy: null, reviewNote: null, reviewedAt: null } : {}),
  };
  if (!old) return void (await tx.cash.create({ data: { runId: r.id, ...data } }));
  await tx.cash.update({ where: { runId: r.id }, data: { ...data, version: { increment: 1 } } });
  const before = asForm(old);
  const changes: Changes = {};
  for (const [k, label] of LABEL) if (before[k] !== form[k]) changes[label] = [before[k], form[k]];
  if (JSON.stringify(before.purchases) !== JSON.stringify(form.purchases)) {
    const show = (l: Purchase[]) => l.map((p) => `${p.name} ${p.amount}`).join(", ") || "-";
    changes.Pembelian = [show(before.purchases), show(form.purchases)];
  }
  if (Object.keys(changes).length) {
    await logActivity(tx, staff, { action: "update", entity: "cash", entityId: r.id, summary: `Mengubah isian ${STAGES[r.stage as Stage].label} ${SHIFTS[r.shift as Shift]} ${r.bizDate}`, changes });
  }
}

export async function reviewDiff(staff: Staff, runId: string, body: { note?: unknown; diff?: unknown }) {
  await requireReviewer(staff);
  const note = text(body.note, 200);
  if (!Number.isInteger(body.diff) || !body.diff) throw badRequest("Tidak ada selisih untuk ditinjau.");
  const r = await prisma.run.findUnique({ where: { id: runId }, include: { cash: true } });
  if (!r?.cash || (r.status !== "submitted" && r.status !== "approved")) throw badRequest("Laporan kasir ini belum dikirim.");
  if (r.ownerId === staff.id) throw new HttpError(403, "Minta head lain atau admin meninjau kas yang kamu tutup sendiri.");
  // Nilai selisih yang dilihat peninjau ikut dikirim, supaya angka yang sempat berubah tidak ikut dianggap ditinjau.
  const { count } = await prisma.cash.updateMany({
    where: { runId, reviewedBy: null, diff: body.diff as number },
    data: { reviewedBy: staff.name, reviewNote: note || null, reviewedAt: new Date() },
  });
  if (!count) throw conflict("Selisih ini sudah ditinjau atau angkanya berubah. Muat ulang halaman.");
  await logActivity(prisma, staff, { action: "review", entity: "cash", entityId: runId, summary: `Meninjau selisih kas ${r.cash.diff} (${SHIFTS[r.shift as Shift]} ${r.bizDate}, ${r.ownerName})${note ? `: ${note}` : ""}` });
}

/** Laporan kasir satu bulan untuk head dan admin. */
export async function cashReport(staff: Staff, q: { month?: unknown }) {
  await requireReviewer(staff);
  const month = typeof q.month === "string" && isDate(`${q.month}-01`) ? q.month : bizDate(new Date()).slice(0, 7);
  const rows = await prisma.run.findMany({
    where: { area: "ksr", status: { in: ["submitted", "approved"] }, bizDate: { gte: `${month}-01`, lt: `${addDays(`${month}-28`, 4).slice(0, 7)}-01` }, cash: { isNot: null } },
    include: { cash: true }, orderBy: [{ bizDate: "desc" }, { submittedAt: "desc" }],
  });
  return {
    month,
    rows: rows.map((r) => ({ id: r.id, bizDate: r.bizDate, shiftLabel: SHIFTS[r.shift as Shift], stage: r.stage, ownerName: r.ownerName, own: r.ownerId === staff.id, status: r.status, cash: toPublicCash(r.cash!) })),
  };
}
