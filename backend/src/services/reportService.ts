// Laporan harian: belanja dan dompetnya, barang rusak, kendala, dan waste.
// Saldo dompet tidak disimpan. Selalu dihitung: isi dompet dikurangi belanja yang tidak ditolak.

import { Prisma, type Purchase, type Report, type Staff } from "@prisma/client";
import prisma from "../prismaClient";
import { AREAS, SHIFTS, TIME, bizDate, hhmm, minOn, shiftsOf, type Shift } from "../engine/rules";
import { GRAM_PER_SHOT, REPORT_TYPES, WASTE_KINDS, WASTE_REASONS, beanGrams, wasteText, type ReportType } from "../engine/report";
import { HttpError, badRequest, conflict, notFound } from "../lib/httpError";
import { logActivity } from "../lib/activity";
import { text } from "../lib/validate";
import { asPeriod, dutyOf, isReviewer, requireDuty, requireReviewer } from "./attendanceService";
import { readPhoto, savePhoto } from "./photoService";

const LOW_WALLET = 50_000;
const REPORT_AREAS = ["bar", "gst", "km", "dpr", "hlm", "ksr"];
const ALIVE = { cancelled: false };
const rupiah = (n: number) => `${n < 0 ? "-" : ""}Rp${Math.abs(n).toLocaleString("id-ID")}`;

type Body = Record<string, unknown>;

function amountOf(v: unknown, label = "Nominal") {
  if (!Number.isInteger(v) || (v as number) < 1 || (v as number) > 100_000_000) throw badRequest(`${label} harus angka bulat lebih dari 0.`);
  return v as number;
}
const areaOf = (v: unknown) => {
  if (!v) return "";
  if (typeof v !== "string" || !REPORT_AREAS.includes(v)) throw badRequest("Area tidak dikenal.");
  return v;
};

/** Staf mencatat saat bertugas. Head dan admin boleh kapan saja. */
async function context(staff: Staff) {
  const now = new Date();
  const duty = (await isReviewer(staff)) ? await dutyOf(staff.id) : await requireDuty(staff.id);
  const date = bizDate(now);
  const shifts = duty ? shiftsOf(asPeriod(duty), now) : [];
  const shift: Shift = shifts.length === 1 ? shifts[0] : minOn(date, now) < TIME.switchAt ? "pg" : "sr";
  return { bizDate: date, shift, at: now, staffId: staff.id, staffName: staff.name };
}

// ---------- dompet ----------

export async function wallet() {
  const [top, spent] = await Promise.all([
    prisma.walletEntry.aggregate({ where: ALIVE, _sum: { amount: true }, _count: true }),
    prisma.purchase.aggregate({ where: { ...ALIVE, status: { not: "rejected" } }, _sum: { amount: true } }),
  ]);
  const balance = (top._sum.amount ?? 0) - (spent._sum.amount ?? 0);
  return { filled: top._count > 0, balance, low: top._count > 0 && balance < LOW_WALLET };
}

/** Isi dompet, atau ambil uang dari dompet (misalnya dikembalikan ke pemilik atau koreksi). */
export async function addWallet(staff: Staff, b: Body) {
  await requireReviewer(staff);
  const out = b.type === "out";
  if (!out && b.type !== "in") throw badRequest("Pilih isi atau ambil.");
  const amount = amountOf(b.amount) * (out ? -1 : 1);
  const note = text(b.note, 200, out ? "Alasan mengambil uang" : undefined);
  const now = new Date();
  await prisma.$transaction(async (tx) => {
    const e = await tx.walletEntry.create({ data: { bizDate: bizDate(now), at: now, amount, note, staffId: staff.id, staffName: staff.name } });
    await logActivity(tx, staff, { action: "create", entity: "wallet_entries", entityId: e.id, summary: `${out ? "Mengambil dari" : "Mengisi"} dompet belanja ${rupiah(Math.abs(amount))}${note ? `: ${note}` : ""}` });
  });
}

/** Salah ketik: pencatatnya di hari yang sama, atau admin. */
export async function cancelWallet(staff: Staff, id: string) {
  const e = await prisma.walletEntry.findUnique({ where: { id } });
  if (!e || e.cancelled) throw notFound("Catatan dompet tidak ditemukan.");
  if (!canCancelWallet(staff, e)) throw new HttpError(403, "Hanya pencatatnya di hari yang sama atau admin yang bisa menghapus.");
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.walletEntry.updateMany({ where: { id, ...ALIVE }, data: { cancelled: true } });
    if (count) await logActivity(tx, staff, { action: "delete", entity: "wallet_entries", entityId: id, summary: `Menghapus catatan dompet ${rupiah(e.amount)} (${e.staffName}, ${e.bizDate})` });
  });
}
const canCancelWallet = (staff: Staff, e: { staffId: string; bizDate: string }) => staff.level === "admin" || (e.staffId === staff.id && e.bizDate === bizDate(new Date()));

// ---------- belanja ----------

export async function addPurchase(staff: Staff, b: Body) {
  // Kunci dari perangkat: kirim ulang karena sinyal putus tidak memotong saldo dua kali.
  if (typeof b.key !== "string" || !/^[\w-]{16,64}$/.test(b.key)) throw badRequest("Isian tidak lengkap. Muat ulang halaman.");
  const photo = readPhoto(b.photo);
  const item = text(b.item, 80, "Beli apa");
  const amount = amountOf(b.amount);
  const note = text(b.note, 300);
  if (!photo && !note) throw badRequest("Lampirkan foto nota. Kalau tidak ada nota, tulis alasannya di catatan.");
  const ctx = await context(staff);
  try {
    await prisma.$transaction(async (tx) => {
      const p = await tx.purchase.create({ data: { key: b.key as string, ...ctx, item, amount, note, photoId: await savePhoto(tx, photo, staff) } });
      await logActivity(tx, staff, { action: "create", entity: "purchases", entityId: p.id, summary: `Belanja ${item} ${rupiah(amount)}` });
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
      const first = await prisma.purchase.findUnique({ where: { key: b.key } });
      if (first?.item === item && first.amount === amount && first.staffId === staff.id) return; // kiriman pertama sudah tersimpan
      throw conflict("Belanja ini ternyata sudah tersimpan dengan isi sebelumnya. Muat ulang, lalu cek daftarnya.");
    }
    throw e;
  }
}

/** Head tidak menilai belanjanya sendiri. Admin juga bisa mengoreksi keputusan yang sudah dibuat. */
const canReviewPurchase = (staff: Staff, reviewer: boolean, p: Purchase) => reviewer && (staff.level === "admin" || p.staffId !== staff.id);

export async function reviewPurchase(staff: Staff, id: string, b: Body) {
  await requireReviewer(staff);
  if (typeof b.ok !== "boolean") throw badRequest("Pilih setujui atau tolak.");
  const note = text(b.note, 200, b.ok ? undefined : "Alasan menolak") || null;
  const p = await prisma.purchase.findUnique({ where: { id } });
  if (!p || p.cancelled) throw notFound("Belanja ini tidak ditemukan. Mungkin sudah dihapus pencatatnya.");
  if (!canReviewPurchase(staff, true, p)) throw new HttpError(403, "Belanjamu sendiri harus dinilai head lain atau admin.");
  const status = b.ok ? "approved" : "rejected";
  if (p.status === status || (p.status !== "waiting" && staff.level !== "admin")) throw conflict("Belanja ini sudah dinilai.");
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.purchase.updateMany({ where: { id, status: p.status, ...ALIVE }, data: { status, reviewedBy: staff.name, reviewedAt: new Date(), reviewNote: note } });
    if (!count) throw conflict("Belanja ini baru saja berubah. Muat ulang lalu cek lagi.");
    await logActivity(tx, staff, {
      action: "review", entity: "purchases", entityId: id, summary: `${b.ok ? "Menyetujui" : "Menolak"} belanja ${p.item} ${rupiah(p.amount)} (${p.staffName}, ${p.bizDate})${note ? `: ${note}` : ""}`,
      ...(p.status === "waiting" ? {} : { changes: { Status: [STATUS[p.status], STATUS[status]] } }),
    });
  });
}
const STATUS = { waiting: "Menunggu", approved: "Disetujui", rejected: "Ditolak" };

export async function cancelPurchase(staff: Staff, id: string) {
  const p = await prisma.purchase.findUnique({ where: { id } });
  if (!p || p.cancelled) throw notFound("Belanja ini tidak ditemukan.");
  if (p.staffId !== staff.id) throw new HttpError(403, "Hanya pencatatnya yang bisa menghapus. Head dan admin bisa menolaknya.");
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.purchase.updateMany({ where: { id, status: "waiting", ...ALIVE }, data: { cancelled: true } });
    if (!count) throw conflict("Belanja ini sudah dinilai, jadi tidak bisa dihapus.");
    await logActivity(tx, staff, { action: "delete", entity: "purchases", entityId: id, summary: `Menghapus belanja ${p.item} ${rupiah(p.amount)} (${p.bizDate})` });
  });
}

// ---------- barang rusak, kendala, waste ----------

const count = (v: unknown, label: string, max = 999) => {
  if (!Number.isInteger(v) || (v as number) < 1 || (v as number) > max) throw badRequest(`${label} harus angka bulat 1 sampai ${max}.`);
  return v as number;
};

async function readReport(b: Body) {
  const base = { item: "", qty: 0, unit: "", area: "", kind: "", reason: "", itemId: null as string | null, note: text(b.note, 300) };
  if (b.type === "rs") return { ...base, type: "rs", item: text(b.item, 60, "Barang apa"), qty: count(b.qty, "Jumlah"), unit: "buah", area: areaOf(b.area) };
  if (b.type === "kd") return { ...base, type: "kd", note: text(b.note, 300, "Apa masalahnya"), area: areaOf(b.area) };
  if (b.type !== "ws") throw badRequest("Pilih jenis laporan.");
  if (typeof b.kind !== "string" || !Object.hasOwn(WASTE_KINDS, b.kind)) throw badRequest("Pilih jenis waste.");
  const ws = { ...base, type: "ws", kind: b.kind };
  if (b.kind === "ke") return { ...ws, item: text(b.item, 60, "Nama beans"), qty: count(b.qty, "Jumlah pull shot", 99), unit: "shot", reason: "kal" };
  if (b.kind === "kf") {
    const g = typeof b.qty === "number" ? Math.round(b.qty * 10) / 10 : 0;
    if (!(g > 0 && g <= 999)) throw badRequest("Isi dose beans dalam gram.");
    return { ...ws, item: text(b.item, 60, "Nama beans"), qty: g, unit: "g", reason: "kal" };
  }
  if (typeof b.reason !== "string" || !Object.hasOwn(WASTE_REASONS, b.reason)) throw badRequest("Pilih alasannya.");
  const w = { ...ws, reason: b.reason, qty: count(b.qty, "Jumlah") };
  if (b.kind === "wm") return { ...w, item: text(b.item, 60, "Nama menu"), unit: "pcs" };
  const item = typeof b.itemId === "string" ? await prisma.stockItem.findUnique({ where: { id: b.itemId } }) : null;
  if (!item?.active) throw badRequest("Pilih bahan prepare.");
  return { ...w, item: item.name, itemId: item.id, unit: item.unit };
}

export async function addReport(staff: Staff, b: Body) {
  const data = await readReport(b);
  const photo = data.type === "ws" ? null : readPhoto(b.photo);
  const ctx = await context(staff);
  await prisma.$transaction(async (tx) => {
    await tx.report.create({ data: { ...ctx, ...data, photoId: await savePhoto(tx, photo, staff) } });
  });
}

const canCancelReport = (staff: Staff, reviewer: boolean, r: Report) => reviewer || (r.staffId === staff.id && r.bizDate === bizDate(new Date()));

export async function cancelReport(staff: Staff, id: string) {
  const r = await prisma.report.findUnique({ where: { id } });
  if (!r || r.cancelled) throw notFound("Laporan ini tidak ditemukan.");
  if (!canCancelReport(staff, await isReviewer(staff), r)) throw new HttpError(403, "Hanya pencatatnya di hari yang sama, head, atau admin yang bisa menghapus.");
  await prisma.$transaction(async (tx) => {
    const { count: n } = await tx.report.updateMany({ where: { id, ...ALIVE }, data: { cancelled: true } });
    if (n) await logActivity(tx, staff, { action: "delete", entity: "reports", entityId: id, summary: `Menghapus laporan ${REPORT_TYPES[r.type as ReportType].toLowerCase()}: ${describe(r).join(", ")} (${r.staffName}, ${r.bizDate})` });
  });
}

/** Kendala selesai, atau dibuka lagi kalau ternyata belum beres. */
export async function solveReport(staff: Staff, id: string, b: Body) {
  await requireReviewer(staff);
  if (typeof b.done !== "boolean") throw badRequest("Pilih selesai atau buka lagi.");
  const { done } = b;
  const note = text(b.note, 200);
  const r = await prisma.report.findUnique({ where: { id } });
  if (!r || r.cancelled || r.type !== "kd") throw notFound("Kendala ini tidak ditemukan.");
  await prisma.$transaction(async (tx) => {
    const { count: n } = await tx.report.updateMany({
      where: { id, ...ALIVE, doneAt: done ? null : { not: null } }, data: done ? { doneAt: new Date(), doneBy: staff.name, doneNote: note } : { doneAt: null, doneBy: null, doneNote: null },
    });
    if (!n) throw conflict(done ? "Kendala ini sudah ditandai selesai." : "Kendala ini sudah terbuka.");
    await logActivity(tx, staff, { action: "update", entity: "reports", entityId: id, summary: `${done ? "Menandai kendala selesai" : "Membuka lagi kendala"}: ${r.note}${note ? ` (${note})` : ""}` });
  });
}

// ---------- tampilan ----------

/** [judul, rincian] */
function describe(r: Report): [string, string] {
  const area = r.area && AREAS[r.area];
  if (r.type === "kd") return [r.note, area];
  if (r.type === "rs") return [`${r.item}, ${r.qty} ${r.unit}`, area];
  const why = r.reason === "kal" ? "" : WASTE_REASONS[r.reason]?.toLowerCase();
  return [r.item, [WASTE_KINDS[r.kind as keyof typeof WASTE_KINDS], wasteText(r.kind, r.qty, r.unit), why].filter(Boolean).join(", ")];
}

type Viewer = { staff: Staff; reviewer: boolean };
const shared = (x: { id: string; bizDate: string; at: Date; shift: string; staffName: string; photoId: string | null }) =>
  ({ id: x.id, bizDate: x.bizDate, at: hhmm(minOn(x.bizDate, x.at)), shiftLabel: SHIFTS[x.shift as Shift], by: x.staffName, photoId: x.photoId });

function reportView(r: Report, { staff, reviewer }: Viewer) {
  const [title, detail] = describe(r);
  return {
    ...shared(r), type: r.type, label: REPORT_TYPES[r.type as ReportType], title, detail, note: r.type === "kd" ? "" : r.note, canDelete: canCancelReport(staff, reviewer, r),
    amount: null, status: r.type === "kd" ? (r.doneAt ? "done" : "open") : "", reviewedBy: r.doneBy, reviewNote: r.doneNote, canReview: r.type === "kd" && reviewer, own: r.staffId === staff.id,
  };
}
function purchaseView(p: Purchase, { staff, reviewer }: Viewer) {
  return {
    ...shared(p), type: "bl", label: REPORT_TYPES.bl, title: p.item, detail: "", note: p.note, canDelete: p.staffId === staff.id && p.status === "waiting",
    amount: p.amount as number | null, status: p.status as string, reviewedBy: p.reviewedBy, reviewNote: p.reviewNote, own: p.staffId === staff.id,
    canReview: canReviewPurchase(staff, reviewer, p) && (p.status === "waiting" || staff.level === "admin"),
  };
}

const openProblems = () => prisma.report.findMany({ where: { ...ALIVE, type: "kd", doneAt: null }, orderBy: { at: "asc" } });

/** Pilihan cepat dari isian sebelumnya, terbaru lebih dulu. */
async function suggestions() {
  const [last, lines, beans, menu] = await Promise.all([
    prisma.report.findMany({ where: { ...ALIVE, type: "ws", kind: { in: ["ke", "kf", "wm"] } }, orderBy: { at: "desc" }, take: 200, select: { kind: true, item: true } }),
    prisma.coffeeLine.findMany({ where: { active: true, type: "esp" }, orderBy: { order: "asc" } }),
    ...["bean", "rm"].map((kind) => prisma.doc.findMany({ where: { kind, cancelled: false }, orderBy: { order: "asc" }, select: { title: true } })),
  ]);
  const extra: Record<string, string[]> = { ke: lines.map((l) => l.name), kf: beans.map((d) => d.title), wm: menu.map((d) => d.title) };
  return Object.fromEntries(Object.entries(extra).map(([k, names]) => [k, [...new Set([...last.filter((x) => x.kind === k).map((x) => x.item), ...names])].slice(0, 8)]));
}

export async function reportPage(staff: Staff, q: { month?: unknown }) {
  const today = bizDate(new Date());
  const month = typeof q.month === "string" && /^\d{4}-(0[1-9]|1[0-2])$/.test(q.month) ? q.month : today.slice(0, 7);
  const inMonth = { ...ALIVE, bizDate: { startsWith: month } };
  const [reviewer, duty, money, problems, waiting, reports, purchases, entries, items, suggest] = await Promise.all([
    isReviewer(staff), dutyOf(staff.id), wallet(), openProblems(),
    prisma.purchase.findMany({ where: { ...ALIVE, status: "waiting" }, orderBy: { at: "asc" } }),
    prisma.report.findMany({ where: inMonth }), prisma.purchase.findMany({ where: inMonth }),
    prisma.walletEntry.findMany({ where: inMonth }),
    prisma.stockItem.findMany({ where: { active: true }, orderBy: { order: "asc" }, select: { id: true, name: true, unit: true } }), suggestions(),
  ]);
  const viewer = { staff, reviewer };
  const waste = reports.filter((r) => r.type === "ws");
  const list = [
    ...reports.map((r) => ({ t: r.at, v: reportView(r, viewer) })), ...purchases.map((p) => ({ t: p.at, v: purchaseView(p, viewer) })),
    ...entries.map((e) => ({
      t: e.at,
      v: {
        ...shared({ ...e, shift: "pg", photoId: null }), type: "dp", label: "Dompet", title: e.amount < 0 ? "Diambil dari dompet" : "Isi dompet", detail: "", note: e.note,
        canDelete: reviewer && canCancelWallet(staff, e), amount: e.amount as number | null, status: "", reviewedBy: null, reviewNote: null, canReview: false, own: e.staffId === staff.id,
      },
    })),
  ].sort((a, b) => b.t.getTime() - a.t.getTime()).map((x) => x.v);
  return {
    month, today, canAdd: reviewer || !!duty, reviewer, wallet: money, gramPerShot: GRAM_PER_SHOT,
    problems: problems.map((r) => reportView(r, viewer)), waiting: waiting.map((p) => purchaseView(p, viewer)), list, items, suggest,
    areas: REPORT_AREAS.map((id) => ({ id, label: AREAS[id] })), reasons: Object.entries(WASTE_REASONS).map(([id, label]) => ({ id, label })),
    totals: {
      spent: purchases.filter((p) => p.status !== "rejected").reduce((n, p) => n + p.amount, 0), broken: reports.filter((r) => r.type === "rs").reduce((n, r) => n + r.qty, 0),
      problems: reports.filter((r) => r.type === "kd").length, beans: Math.round(waste.reduce((n, r) => n + beanGrams(r.kind, r.qty), 0)), menu: waste.filter((r) => r.kind === "wm").reduce((n, r) => n + r.qty, 0),
    },
  };
}

/** Untuk dashboard: yang perlu dinilai dan dibereskan. */
export async function reportTodo(staff: Staff) {
  const viewer = { staff, reviewer: true };
  const [waiting, problems, money] = await Promise.all([prisma.purchase.findMany({ where: { ...ALIVE, status: "waiting" }, orderBy: { at: "asc" } }), openProblems(), wallet()]);
  return { purchases: waiting.map((p) => purchaseView(p, viewer)), problems: problems.map((r) => reportView(r, viewer)), wallet: money };
}

/** Untuk halaman Tugas. */
export async function reportBrief(staff: Staff) {
  const [problems, rejected] = await Promise.all([
    prisma.report.count({ where: { ...ALIVE, type: "kd", doneAt: null } }),
    prisma.purchase.count({ where: { ...ALIVE, staffId: staff.id, status: "rejected", reviewedAt: { gte: new Date(Date.now() - 2 * 86_400_000) } } }),
  ]);
  return { problems, rejected };
}

/** Untuk serah terima: yang dicatat di shift itu, dan semua kendala yang masih terbuka. */
export async function shiftReports(date: string, shift: Shift) {
  const here = { ...ALIVE, bizDate: date, shift };
  const [reports, purchases, problems, money] = await Promise.all([
    prisma.report.findMany({ where: { ...here, type: { not: "kd" } }, orderBy: { at: "asc" } }),
    prisma.purchase.findMany({ where: { ...here, status: { not: "rejected" } }, orderBy: { at: "asc" } }), openProblems(), wallet(),
  ]);
  return {
    items: [
      ...purchases.map((p) => ({ title: `Belanja ${p.item}`, detail: [rupiah(p.amount), p.note].filter(Boolean).join(". ") })),
      ...reports.map((r) => {
        const [title, detail] = describe(r);
        return { title: `${REPORT_TYPES[r.type as ReportType]}: ${title}`, detail: [detail, r.note].filter(Boolean).join(". ") };
      }),
    ],
    problems: problems.map((r) => ({ title: r.note, detail: [r.area && AREAS[r.area], `sejak ${r.bizDate}`].filter(Boolean).join(", ") })),
    balance: money.filled ? money.balance : null,
  };
}

/** Bahan prepare yang dibuang setelah hitungan terakhir. */
export const wastedPrep = (after: Date) => prisma.report.findMany({ where: { ...ALIVE, type: "ws", kind: "wp", at: { gt: after } }, select: { itemId: true, qty: true } });
