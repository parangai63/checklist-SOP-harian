// Raport harian, mingguan, bulanan, dan per orang. Semua angka dihitung dari catatan aslinya, tidak ada ringkasan yang disimpan.
// Raport kedai hanya untuk head dan admin. Staf melihat raportnya sendiri.

import type { Staff } from "@prisma/client";
import prisma from "../prismaClient";
import { beanGrams } from "../engine/report";
import { datesOf, isFrequent, percent, rangeOf, type PeriodKind } from "../engine/raport";
import { ROUND_AREAS, shiftOfMinute } from "../engine/rounds";
import { AREAS, SHIFTS, STAGES, addDays, bizDate, hhmm, isDate, minOn, shiftsOf, windowOf, workMinutes, type Shift, type Stage } from "../engine/rules";
import { badRequest } from "../lib/httpError";
import { asPeriod, isReviewer, settle } from "./attendanceService";
import { runTitle } from "./runService";
import { getRounds } from "./roundService";
import { getRules } from "./settingsService";
import { wallet } from "./reportService";

const SENT = ["submitted", "approved"];
const WORK_STAGES = (Object.keys(STAGES) as Stage[]).filter((s) => s !== "ru" && s !== "pri");
const rupiah = (n: number) => `${n < 0 ? "-" : ""}Rp${Math.abs(n).toLocaleString("id-ID")}`;
const key = (...p: string[]) => p.join("|");
const sum = <T>(l: T[], f: (x: T) => number) => l.reduce((n, x) => n + f(x), 0);

type Range = { from: string; to: string };
const within = ({ from, to }: Range) => ({ gte: from, lte: to });

/** Shift yang benar-benar dijalani: ada yang absen di dalamnya. Kedai libur jadi tidak mengurangi nilai. */
async function activeShifts(r: Range, now: Date) {
  const rows = await prisma.attendance.findMany({ where: { bizDate: within(r), cancelled: false }, include: { staff: { select: { name: true } } }, orderBy: { clockIn: "asc" } });
  return { rows, active: new Set(rows.flatMap((a) => shiftsOf(asPeriod(a), now).map((s) => key(a.bizDate, s)))) };
}

/** Satu baris per area dan tahap yang seharusnya selesai. Yang batas kirimnya belum lewat hari ini tidak ikut dihitung. */
async function checklist(r: Range, active: Set<string>, now: Date) {
  const [tasks, runs, { times }] = await Promise.all([
    prisma.task.findMany({ where: { stage: { in: WORK_STAGES }, NOT: { area: "pri" } }, select: { stage: true, area: true, fromDate: true, toDate: true } }),
    prisma.run.findMany({ where: { bizDate: within(r), personId: "", stage: { in: WORK_STAGES } }, include: { ticks: { select: { done: true, staffId: true } } } }),
    getRules(),
  ]);
  const today = bizDate(now);
  const min = minOn(today, now);
  const found = new Map(runs.map((x) => [key(x.bizDate, x.shift, x.stage, x.area), x]));
  const places = [...new Set(tasks.map((t) => key(t.stage, t.area)))].map((k) => k.split("|") as [Stage, string]);
  return datesOf(r.from, r.to < today ? r.to : today).flatMap((date) =>
    places.flatMap(([stage, area]) => STAGES[stage].shifts.flatMap((shift) => {
      const run = found.get(key(date, shift, stage, area));
      if (!run && !active.has(key(date, shift))) return [];
      const sent = !!run && SENT.includes(run.status);
      if (!sent && date === today && min <= (windowOf(stage, shift, times).due ?? 0)) return [];
      const planned = tasks.filter((t) => t.stage === stage && t.area === area && (!t.fromDate || t.fromDate <= date) && (!t.toDate || t.toDate > date)).length;
      const total = sent ? run.total : Math.max(planned, run?.ticks.length ?? 0);
      return total ? [{ date, shift, stage, area, run, sent, total, done: run?.ticks.filter((t) => t.done).length ?? 0 }] : [];
    })));
}
type Row = Awaited<ReturnType<typeof checklist>>[number];
const score = (l: Row[]) => {
  const [done, total] = [sum(l, (x) => x.done), sum(l, (x) => x.total)];
  return { done, total, percent: percent(done, total), late: l.filter((x) => x.run?.late).length, returned: sum(l, (x) => x.run?.returns ?? 0), unsent: l.filter((x) => !x.sent).length };
};

type Att = Awaited<ReturnType<typeof activeShifts>>["rows"];
const presence = (l: Att, today: string) => ({
  days: new Set(l.map((a) => a.bizDate)).size, minutes: sum(l, (a) => workMinutes(a) ?? 0), late: l.filter((a) => a.late).length, open: l.filter((a) => !a.clockOut && a.bizDate < today).length,
});

type Card = { title: string; value: string; detail: string; tone: "plain" | "ok" | "wait" | "bad"; to: string; empty: boolean };

async function cards(r: Range, active: Set<string>, now: Date): Promise<Card[]> {
  const when = { bizDate: within(r) };
  const alive = { ...when, cancelled: false };
  const today = bizDate(now);
  const min = minOn(today, now);
  const [cash, purchases, money, counts, preps, restock, rounds, checks, coffee, lines, reports, openProblems, maint, events, tasksOpen, customers, notes] = await Promise.all([
    prisma.cash.findMany({ where: { run: { ...when, stage: "tk", status: { in: ["submitted", "approved"] } } } }),
    prisma.purchase.findMany({ where: { ...alive, status: { not: "rejected" } } }), wallet(),
    prisma.stockCount.count({ where: when }), prisma.prepLog.findMany({ where: alive }),
    prisma.supplyEntry.findMany({ where: { ...alive, type: "in" }, include: { supplier: { select: { label: true } } } }),
    getRounds(), prisma.patrolCheck.findMany({ where: alive }), prisma.calibration.findMany({ where: { ...when, mode: { not: "none" } } }),
    prisma.coffeeLine.count({ where: { active: true, type: "esp", regular: true } }), prisma.report.findMany({ where: alive }), prisma.report.count({ where: { type: "kd", cancelled: false, doneAt: null } }),
    prisma.maintenanceLog.findMany({ where: { date: within(r), cancelled: false } }), prisma.event.findMany({ where: { date: within(r), cancelled: false } }),
    prisma.event.count({ where: { kind: "tk", cancelled: false, doneAt: null, date: { lt: today } } }), prisma.customer.count({ where: { ...alive } }),
    prisma.dayNote.findMany({ where: { date: within(r), closed: true } }),
  ]);
  const dates = datesOf(r.from, r.to < today ? r.to : today);
  const closed = new Set(notes.map((n) => n.date));
  const out: Card[] = [];
  const add = (title: string, value: string, detail: (string | false)[], tone: Card["tone"], to: string, used: number) => out.push({ title, value, detail: detail.filter(Boolean).join(". "), tone, to, empty: !used && tone !== "wait" && tone !== "bad" });

  const diffs = cash.filter((c) => c.diff);
  add("Kasir", cash.length ? `${cash.length} tutup kasir` : "Belum ada", cash.length ? [`Setoran tunai ${rupiah(sum(cash, (c) => (c.counted ?? 0) - c.float))}`, diffs.length ? `${diffs.length} shift selisih, total ${rupiah(sum(diffs, (c) => c.diff!))}` : "Semua kas pas"] : [],
    diffs.some((c) => !c.reviewedBy) ? "bad" : diffs.length ? "wait" : cash.length ? "ok" : "plain", "/kasir", cash.length);
  add("Belanja", rupiah(sum(purchases, (p) => p.amount)), [`${purchases.length} belanja`, money.filled && `saldo dompet sekarang ${rupiah(money.balance)}`], money.low ? "wait" : "plain", "/laporan", purchases.length);

  const planned = dates.flatMap((d) => (closed.has(d) ? [] : ROUND_AREAS.flatMap((a) => rounds.areas[a].times.filter((t) => active.has(key(d, shiftOfMinute(t))) && (d < today || min > t + rounds.until)).map((t) => key(d, a, String(t))))));
  const filled = new Set(checks.filter((c) => c.slot !== null).map((c) => key(c.bizDate, c.area, String(c.slot))));
  const missed = planned.filter((k) => !filled.has(k)).length;
  const findings = checks.filter((c) => !c.ok);
  const lateChecks = checks.filter((c) => c.late).length;
  add("Keliling", planned.length ? `${planned.length - missed} dari ${planned.length} jadwal` : `${checks.length} cek`, [missed > 0 && `${missed} terlewat`, lateChecks > 0 && `${lateChecks} terlambat`, `${findings.length} temuan, ${findings.filter((c) => !c.fixedAt).length} belum dibenahi`], missed || findings.some((c) => !c.fixedAt) ? "wait" : "ok", "/keliling", planned.length + checks.length);

  const expected = dates.flatMap((d) => (["pg", "sr"] as Shift[]).filter((s) => active.has(key(d, s)) && (d < today || min > (s === "pg" ? 15.5 : 25) * 60))).length;
  const empty = Math.max(0, expected - counts);
  const made = [...preps.reduce((m, p) => m.set(`${p.name}|${p.unit}`, (m.get(`${p.name}|${p.unit}`) ?? 0) + p.qty), new Map<string, number>())].sort((a, b) => b[1] - a[1]);
  add("Prepare", `${preps.length} kali dibuat`, [made.slice(0, 4).map(([k, n]) => `${k.split("|")[0]} ${n} ${k.split("|")[1]}`).join(", ") + (made.length > 4 ? `, dan ${made.length - 4} lainnya` : "")], "plain", "/stok", preps.length);
  add("Hitung stok closing", `${counts} kali`, [empty ? `${empty} closing belum diisi` : expected > 0 && "Semua closing terisi"], empty ? "wait" : expected ? "ok" : "plain", "/stok", counts);
  const inbound = restock.reduce((m, e) => m.set(e.supplier.label, (m.get(e.supplier.label) ?? 0) + sum(Object.values(e.quantities as Record<string, number>), (n) => n)), new Map<string, number>());
  if (inbound.size) add("Restok supplier", `${restock.length} kali`, [[...inbound].map(([l, n]) => `${l} ${n}`).join(", ")], "plain", "/stok", restock.length);

  const skipped = lines ? dates.filter((d) => active.has(key(d, "pg")) && d < today && !coffee.some((c) => c.bizDate === d)).length : 0;
  const recals = sum(coffee, (c) => c.recals);
  const beans = Math.round(sum(reports.filter((x) => x.type === "ws"), (x) => beanGrams(x.kind, x.qty)));
  add("Kalibrasi", `${coffee.length} kali`, [recals > 0 && `${recals} kalibrasi ulang`, beans > 0 && `${beans.toLocaleString("id-ID")} g beans terpakai`, skipped > 0 && `${skipped} hari tanpa kalibrasi`], skipped ? "wait" : "plain", "/kalibrasi", coffee.length + beans);

  const of = (type: string) => reports.filter((x) => x.type === type);
  const waste = of("ws").filter((x) => x.kind === "wm" || x.kind === "wp");
  add("Waste", `${sum(waste, (x) => x.qty)} porsi atau batch`, [`Menu ${sum(waste.filter((x) => x.kind === "wm"), (x) => x.qty)}, prepare ${sum(waste.filter((x) => x.kind === "wp"), (x) => x.qty)}`], "plain", "/laporan", waste.length);
  add("Barang rusak", `${sum(of("rs"), (x) => x.qty)} barang`, [of("rs").slice(0, 3).map((x) => x.item).join(", ")], of("rs").length ? "wait" : "ok", "/laporan", of("rs").length);
  add("Kendala", `${of("kd").length} dilaporkan`, [openProblems ? `${openProblems} belum selesai (semua tanggal)` : "Semua sudah selesai"], openProblems ? "wait" : "ok", "/laporan", of("kd").length);
  add("Maintenance", `${maint.length} selesai`, [sum(maint, (m) => m.cost) > 0 && `Biaya ${rupiah(sum(maint, (m) => m.cost))}`], "plain", "/maintenance", maint.length);
  const guests = events.filter((e) => e.kind === "rs");
  add("Event dan reservasi", `${events.filter((e) => e.kind !== "tk").length} tercatat`, [guests.length > 0 && `${guests.length} reservasi, ${sum(guests, (e) => e.guests)} orang`, tasksOpen > 0 && `${tasksOpen} task lewat batas`], tasksOpen ? "wait" : "plain", "/info", events.length);
  add("Pelanggan loyal", `${customers} baru`, [], "plain", "/pelanggan", customers);
  return out;
}

/** Jumlah pekerjaan per orang. */
async function work(r: Range, staffId?: string) {
  const when = { bizDate: within(r) };
  const who = staffId ? { staffId } : {};
  const [ticks, runs, preps, checks, coffee, purchases] = await Promise.all([
    prisma.tick.groupBy({ by: ["staffId"], where: { ...who, done: true, run: when }, _count: true }),
    prisma.run.findMany({ where: { ...when, personId: "", stage: { in: WORK_STAGES }, ...(staffId ? { ownerId: staffId } : {}) }, orderBy: [{ bizDate: "desc" }, { startedAt: "desc" }] }),
    prisma.prepLog.count({ where: { ...when, ...who, cancelled: false } }), prisma.patrolCheck.count({ where: { ...when, ...who, cancelled: false } }),
    prisma.calibration.count({ where: { ...when, ...who, mode: "new" } }), prisma.purchase.count({ where: { ...when, ...who, cancelled: false } }),
  ]);
  return { ticks: new Map(ticks.map((t) => [t.staffId, t._count])), runs, preps, checks, coffee, purchases };
}

async function personReport(r: Range, id: string, rows: Att, today: string) {
  const w = await work(r, id);
  const mine = rows.filter((a) => a.staffId === id);
  return {
    ...presence(mine, today), ticks: w.ticks.get(id) ?? 0, areas: w.runs.length, returned: sum(w.runs, (x) => x.returns), lateAreas: w.runs.filter((x) => x.late).length,
    others: [["Prepare dibuat", w.preps], ["Cek keliling", w.checks], ["Kalibrasi", w.coffee], ["Belanja dicatat", w.purchases]].filter(([, n]) => n).map(([title, n]) => ({ title: String(title), detail: `${n} kali` })),
    attendance: mine.map((a) => ({ date: a.bizDate, in: hhmm(minOn(a.bizDate, a.clockIn)), out: a.clockOut && hhmm(minOn(a.bizDate, a.clockOut)), minutes: workMinutes(a), late: a.late, autoOut: a.autoOut })).reverse(),
    runs: w.runs.slice(0, 60).map((x) => ({ id: x.id, date: x.bizDate, title: runTitle(x), status: x.status, late: x.late, returns: x.returns })),
  };
}

/** Pola 30 hari terakhir, bahan ngobrol untuk head. Hanya yang sering yang ditampilkan. */
async function patterns(id: string, to: string) {
  const when = { bizDate: { gte: addDays(to, -29), lte: to } };
  const [att, runs] = await Promise.all([
    prisma.attendance.findMany({ where: { ...when, staffId: id, cancelled: false, OR: [{ late: true }, { autoOut: true }] } }),
    prisma.run.findMany({ where: { ...when, ownerId: id, personId: "", stage: { in: WORK_STAGES }, OR: [{ late: true }, { returns: { gt: 0 } }] } }),
  ]);
  const all: [string, { bizDate: string }[]][] = [
    ["Telat masuk", att.filter((a) => a.late)], ["Lupa absen keluar", att.filter((a) => a.autoOut)],
    ["Area terlambat dikirim", runs.filter((r) => r.late)], ["Area dikembalikan", runs.filter((r) => r.returns > 0)],
  ];
  return all.map(([title, l]) => ({ title, dates: [...new Set(l.map((x) => x.bizDate))].sort() })).filter((p) => isFrequent(p.dates));
}

export async function raport(staff: Staff, q: { period?: unknown; date?: unknown; staffId?: unknown }) {
  const now = new Date();
  await settle(now);
  const today = bizDate(now);
  const kind = (q.period === "w" || q.period === "m" ? q.period : "d") as PeriodKind;
  if (q.date && !isDate(q.date)) throw badRequest("Tanggal tidak dikenal.");
  const date = isDate(q.date) && q.date < today ? q.date : today;
  const r = rangeOf(kind, date);
  const reviewer = await isReviewer(staff);
  const people = reviewer ? await prisma.staff.findMany({ where: { NOT: { level: "admin" } }, select: { id: true, name: true }, orderBy: { name: "asc" } }) : [];
  const person = reviewer ? people.find((p) => p.id === q.staffId) : { id: staff.id, name: staff.name };
  const { rows, active } = await activeShifts(r, now);
  const head = { kind, ...r, today, prev: addDays(r.from, -1), next: r.to < today ? addDays(r.to, 1) : null, reviewer, people, person: person ?? null };
  if (person) return { ...head, own: { ...(await personReport(r, person.id, rows, today)), patterns: reviewer ? await patterns(person.id, r.to < today ? r.to : today) : null }, shop: null };

  const before = rangeOf(kind, head.prev);
  const past = await activeShifts(before, now);
  const [list, old, w] = await Promise.all([checklist(r, active, now), checklist(before, past.active, now), work(r)]);
  const group = (f: (x: Row) => string) => [...list.reduce((m, x) => m.set(f(x), [...(m.get(f(x)) ?? []), x]), new Map<string, Row[]>())];
  return {
    ...head, own: null,
    shop: {
      ...score(list), before: score(old).percent,
      days: group((x) => x.date).map(([d, l]) => ({ date: d, ...score(l) })).reverse(),
      areas: group((x) => x.area).map(([a, l]) => ({ area: a, label: AREAS[a], ...score(l) })),
      unsentList: kind === "d" ? list.filter((x) => !x.sent).map((x) => `${runTitle(x)} (${SHIFTS[x.shift].toLowerCase()})`) : [],
      team: people.map((p) => ({
        ...p, ...presence(rows.filter((a) => a.staffId === p.id), today), ticks: w.ticks.get(p.id) ?? 0, areas: w.runs.filter((x) => x.ownerId === p.id).length, returned: sum(w.runs.filter((x) => x.ownerId === p.id), (x) => x.returns),
      })).filter((p) => p.days || p.ticks),
      cards: await cards(r, active, now),
    },
  };
}
