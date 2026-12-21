// Pengerjaan checklist: mulai, centang, kirim, setujui, kembalikan.
// Setiap perubahan mengunci baris run, jadi centang tidak bisa menyelip saat area dikirim atau dinilai.

import type { Attendance, Cash, Prisma, Run, Staff, Task, Tick } from "@prisma/client";
import prisma from "../prismaClient";
import {
  AREAS, SHIFTS, STAGES, addDays, bizDate, currentStage, hhmm, isShiftLocked, minOn, shiftsOf, windowOf, type Shift, type Stage, type Times,
} from "../engine/rules";
import { HttpError, badRequest, conflict, notFound } from "../lib/httpError";
import { logActivity } from "../lib/activity";
import { actionTime, text } from "../lib/validate";
import { asPeriod, canExtend, checkInOptions, covers, dutyOf, isHeadPost, isReviewer, requireDuty, requireReviewer, settle, toPublicAttendance } from "./attendanceService";
import { cashMissing } from "../engine/cash";
import { coffeeTodo, shiftCoffee } from "./coffeeService";
import { asForm, saveCash as writeCash, toPublicCash } from "./cashService";
import { previousShift, readNotes, refLabel, unread, type ShiftRef } from "./handoverService";
import { cardOfDay } from "./docService";
import { eventsNow } from "./eventService";
import { getPlace } from "./locationService";
import { maintenanceBrief, maintenanceTodo } from "./maintenanceService";
import { reportBrief, reportTodo, shiftReports } from "./reportService";
import { restView, roundsBrief, roundsTodo, shiftRounds } from "./roundService";
import { getDayNote, getRules } from "./settingsService";
import { activeItems, currentStock, shiftStock } from "./stockService";
import { cashSupplies, supplyList, syncFromCash } from "./supplyService";

type Db = Prisma.TransactionClient;
export type Def = { shift: Shift; stage: Stage; area: string };

const WORK_AREAS = ["bar", "gst", "km", "dpr", "hlm", "ksr", "hd"];
const CASH_STAGES: Stage[] = ["bk", "tk"];
const FREE_STAGES: Stage[] = ["pri", "ru"]; // tanpa kirim dan approval

const activeOn = (date: string): Prisma.TaskWhereInput => ({
  AND: [{ OR: [{ fromDate: null }, { fromDate: { lte: date } }] }, { OR: [{ toDate: null }, { toDate: { gt: date } }] }],
});
/** Tugas untuk satu pengerjaan. Tugas pribadi pagi = tahap op, sore = sisanya. */
function taskWhere(d: Def, date: string): Prisma.TaskWhereInput {
  if (d.stage === "pri") return { area: "pri", stage: d.shift === "pg" ? "op" : { in: ["sw", "cl"] }, ...activeOn(date) };
  if (d.stage === "ru") return { stage: "ru", ...activeOn(date) };
  return { stage: d.stage, area: d.area, ...activeOn(date) };
}
const tasksFor = (db: Db, d: Def, date: string) => db.task.findMany({ where: taskWhere(d, date), orderBy: [{ order: "asc" }, { id: "asc" }] });

function readDef(q: { shift?: unknown; stage?: unknown; area?: unknown }): Def {
  const { shift, stage, area } = q as Record<string, string>;
  const ok = typeof shift === "string" && typeof stage === "string" && typeof area === "string"
    && Object.hasOwn(SHIFTS, shift) && Object.hasOwn(STAGES, stage) && STAGES[stage as Stage].shifts.includes(shift as Shift)
    && (stage === "pri" ? area === "pri" : stage === "ru" ? area === "all" : WORK_AREAS.includes(area) && (area === "ksr") === CASH_STAGES.includes(stage as Stage));
  if (!ok) throw notFound("Area atau tahap tidak ditemukan.");
  return { shift: shift as Shift, stage: stage as Stage, area };
}
const headOnly = (d: Pick<Def, "stage" | "area">) => d.area === "hd" || d.stage === "ru";
export const runTitle = (r: { area: string; stage: string }) => (FREE_STAGES.includes(r.stage as Stage) ? AREAS[r.area] : r.area === "ksr" ? STAGES[r.stage as Stage].label : `${AREAS[r.area]}, ${STAGES[r.stage as Stage].label}`);

/** Alasan tidak boleh mengerjakan. Kosong = boleh. Head yang bertugas boleh mengisi susulan di kedua shift. */
function workBlock(a: Attendance | null, d: Def, now: Date): string {
  if (!a) return "Absen masuk dulu untuk mengerjakan tugas.";
  const head = isHeadPost(a);
  if (headOnly(d) && !head) return "Bagian ini khusus head yang bertugas.";
  if (d.stage === "pri") return covers(a, d.shift, now) ? "" : `Kamu tidak bertugas di shift ${SHIFTS[d.shift].toLowerCase()}.`;
  if (head) return "";
  if (!covers(a, d.shift, now)) return `Kamu tidak bertugas di shift ${SHIFTS[d.shift].toLowerCase()}.`;
  return isShiftLocked(d.shift, minOn(a.bizDate, now)) ? `Shift ${SHIFTS[d.shift].toLowerCase()} sudah ditutup. Minta head mengisi susulan.` : "";
}

/** Kasir: hanya penanggung jawab kasir shift itu, atau siapa saja kalau belum ada. Head bisa menggantikan. */
async function cashBlock(staff: Staff, a: Attendance, d: Def, times: Times, now: Date): Promise<string> {
  if (d.area !== "ksr" || isHeadPost(a)) return "";
  const { start } = windowOf(d.stage, d.shift, times);
  if (minOn(a.bizDate, now) < start) return `${STAGES[d.stage].label} dibuka jam ${hhmm(start)}.`;
  const cashiers = (await prisma.attendance.findMany({
    where: { bizDate: a.bizDate, position: "ks", clockOut: null, cancelled: false }, include: { staff: { select: { name: true } } },
  })).filter((x) => covers(x, d.shift, now));
  if (!cashiers.length || cashiers.some((x) => x.staffId === staff.id)) return "";
  return `Penanggung jawab kasir shift ini: ${cashiers.map((x) => x.staff.name).join(", ")}.`;
}
const READ_FIRST = "Baca serah terima dari shift sebelumnya dulu.";

type RunFull = Run & { ticks: Tick[]; cash?: Cash | null };
/** Angka kasir hanya ikut kalau `withCash`, untuk pengisinya dan pemeriksa. */
function toPublicRun(r: RunFull, withCash = false) {
  const helpers = [...new Set(r.ticks.filter((t) => t.staffId !== r.ownerId).map((t) => t.staffName))];
  return {
    id: r.id, bizDate: r.bizDate, shift: r.shift, shiftLabel: SHIFTS[r.shift as Shift], stage: r.stage, area: r.area, title: runTitle(r), status: r.status,
    ownerId: r.ownerId, ownerName: r.ownerName, helpers, early: r.early, late: r.late, returns: r.returns,
    startedAt: hhmm(minOn(r.bizDate, r.startedAt)), submittedAt: r.submittedAt ? hhmm(minOn(r.bizDate, r.submittedAt)) : null,
    reviewedBy: r.reviewedBy, reviewNote: r.reviewNote, selfReview: r.selfReview, confirmedBy: r.confirmedBy,
    done: r.ticks.filter((t) => t.done).length, skipped: r.ticks.filter((t) => !t.done).map((t) => ({ title: t.title, reason: t.reason, by: t.staffName })), total: r.total,
    cash: withCash && r.cash ? toPublicCash(r.cash) : null,
  };
}
export type PublicRun = ReturnType<typeof toPublicRun>;

// ---------- halaman Tugas ----------

/** Ringkasan area satu shift: tiap area berisi tahap-tahapnya dan kemajuannya. */
async function board(date: string, shift: Shift, withHead: boolean, times: Times, min: number) {
  const stages = (Object.keys(STAGES) as Stage[]).filter((s) => !FREE_STAGES.includes(s) && STAGES[s].shifts.includes(shift));
  const areas = WORK_AREAS.filter((a) => withHead || a !== "hd");
  const [counts, runs] = await Promise.all([
    prisma.task.groupBy({ by: ["stage", "area"], where: { stage: { in: stages }, area: { in: areas }, ...activeOn(date) }, _count: true }),
    prisma.run.findMany({ where: { bizDate: date, shift, personId: "", stage: { in: stages } }, include: { ticks: true } }),
  ]);
  return areas.map((area) => ({
    area, label: AREAS[area], current: currentStage(shift, min, times, area),
    stages: stages.flatMap((stage) => {
      const run = runs.find((r) => r.area === area && r.stage === stage);
      const total = counts.find((c) => c.area === area && c.stage === stage)?._count ?? 0;
      if (!total && !run) return [];
      const { start, due } = windowOf(stage, shift, times);
      const { label } = STAGES[stage];
      return [{ stage, label, total: run?.submittedAt ? run.total : total, opens: hhmm(start), opensMin: start, due: due === null ? null : hhmm(due), run: run ? toPublicRun(run) : null }];
    }),
  })).filter((a) => a.stages.length);
}

async function freeProgress(d: Def, date: string, personId: string) {
  const [total, run] = await Promise.all([
    prisma.task.count({ where: taskWhere(d, date) }),
    prisma.run.findUnique({ where: { bizDate_shift_stage_area_personId: { bizDate: date, shift: d.shift, stage: d.stage, area: d.area, personId } }, include: { ticks: true } }),
  ]);
  return { total, done: run?.ticks.filter((t) => t.done).length ?? 0 };
}

export async function today(staff: Staff) {
  const now = new Date();
  await settle(now);
  const date = bizDate(now);
  const min = minOn(date, now);
  const [{ times }, dayNote, duty, mine] = await Promise.all([
    getRules(),
    getDayNote(date),
    dutyOf(staff.id, prisma, now),
    prisma.attendance.findMany({ where: { staffId: staff.id, bizDate: date, cancelled: false }, orderBy: { clockIn: "asc" } }),
  ]);
  const shifts = duty ? shiftsOf(asPeriod(duty), now) : [];
  const head = isHeadPost(duty);
  const { count, needs } = await currentStock(await activeItems());
  const reviewer = await isReviewer(staff);
  return {
    learn: await cardOfDay(date), events: await eventsNow(staff, reviewer, shifts), coffee: await coffeeTodo(), maintenance: await maintenanceBrief(reviewer),
    stock: { counted: !!count, needs: needs.length }, reports: await reportBrief(staff), rounds: await roundsBrief(), rest: await restView(staff, duty),
    bizDate: date, minutes: min, dayNote, reviewer,
    duty: duty && { ...toPublicAttendance(duty, now), canExtend: canExtend(duty, now) },
    earlier: mine.filter((a) => a.id !== duty?.id).map((a) => toPublicAttendance(a, now)),
    checkIn: duty || staff.level === "admin" ? null : await checkInOptions(staff),
    boards: await Promise.all(shifts.map(async (shift) => ({
      shift, label: SHIFTS[shift], locked: !head && isShiftLocked(shift, min),
      handover: duty && refOrNull(await unread(staff.id, duty, shift)),
      areas: await board(date, shift, head, times, min),
      personal: await freeProgress({ shift, stage: "pri", area: "pri" }, date, staff.id),
      routine: head ? await freeProgress({ shift, stage: "ru", area: "all" }, date, "") : null,
    }))),
  };
}

const refOrNull = (r: ShiftRef | null) => r && refLabel(r);

const personOf = (d: Def, staff: Staff) => (d.stage === "pri" ? staff.id : "");

export async function runDetail(staff: Staff, q: { shift?: unknown; stage?: unknown; area?: unknown }) {
  const d = readDef(q);
  const now = new Date();
  await settle(now);
  const date = bizDate(now);
  const [{ times, float }, reviewer, duty, tasks, run] = await Promise.all([
    getRules(),
    isReviewer(staff),
    dutyOf(staff.id, prisma, now),
    tasksFor(prisma, d, date),
    prisma.run.findUnique({ where: { bizDate_shift_stage_area_personId: { bizDate: date, ...d, personId: personOf(d, staff) } }, include: { ticks: true, cash: true } }),
  ]);
  const { start, due } = windowOf(d.stage, d.shift, times);
  const block = workBlock(duty, d, now) || (duty ? await cashBlock(staff, duty, d, times, now) : "");
  const handover = duty && !block ? await unread(staff.id, duty, d.shift) : null;
  const early = minOn(date, now) < start;
  return {
    ...d, title: runTitle(d), shiftLabel: SHIFTS[d.shift], free: FREE_STAGES.includes(d.stage), block: handover ? READ_FIRST : block, handover: refOrNull(handover), isHead: isHeadPost(duty),
    opens: early ? hhmm(start) : null, due: due === null ? null : hhmm(due),
    // Pengingat saja, tidak menahan Kirim.
    stockReminder: d.area === "bar" && (d.stage === "cp" || d.stage === "cl") && !(await shiftStock(date, d.shift)),
    run: run && toPublicRun(run, !block || reviewer),
    cashSetup: d.area === "ksr" ? { float: run?.cash?.float ?? float, supplies: d.stage === "tk" ? await cashSupplies() : [] } : null,
    tasks: mergeTicks(tasks, run?.ticks ?? [], date),
  };
}

/** Tugas yang berlaku hari ini, ditambah tugas yang sudah dicentang lalu dihapus admin di hari yang sama. */
function mergeTicks(tasks: Task[], ticks: Tick[], date: string) {
  const view = (id: string, group: string, title: string, hint: string, t?: Tick) =>
    ({ id, group, title, hint, tick: t ? { done: t.done, reason: t.reason, by: t.staffName, at: hhmm(minOn(date, t.at)) } : null });
  const known = new Set(tasks.map((t) => t.id));
  return [
    ...tasks.map((t) => view(t.id, t.group, t.title, t.hint, ticks.find((x) => x.taskId === t.id))),
    ...ticks.filter((x) => !known.has(x.taskId)).map((x) => view(x.taskId, "Tugas yang sudah dihapus", x.title, "", x)),
  ];
}

// ---------- mengerjakan ----------

async function assertWork(staff: Staff, d: Def) {
  const a = await requireDuty(staff.id);
  const now = new Date();
  const rules = await getRules();
  const block = workBlock(a, d, now) || (await cashBlock(staff, a, d, rules.times, now)) || ((await unread(staff.id, a, d.shift)) ? READ_FIRST : "");
  if (block) throw new HttpError(403, block);
  return { date: a.bizDate, now, ...rules };
}

export async function startRun(staff: Staff, body: { shift?: unknown; stage?: unknown; area?: unknown }) {
  const d = readDef(body);
  const { date, now, times } = await assertWork(staff, d);
  if (!(await prisma.task.count({ where: taskWhere(d, date) }))) throw badRequest("Belum ada tugas di bagian ini.");
  const { count } = await prisma.run.createMany({
    data: { bizDate: date, ...d, personId: personOf(d, staff), ownerId: staff.id, ownerName: staff.name, startedAt: now, early: minOn(date, now) < windowOf(d.stage, d.shift, times).start },
    skipDuplicates: true,
  });
  // Orang lain menekan Mulai lebih dulu: ikut membantu di pengerjaan yang sama.
  if (!count && !FREE_STAGES.includes(d.stage)) throw conflict("Area ini baru saja dimulai orang lain. Kamu bisa langsung ikut mencentang.");
}

async function lockRun(tx: Db, id: string) {
  await tx.$queryRaw`SELECT 1 FROM runs WHERE id = ${id} FOR UPDATE`;
  const r = await tx.run.findUnique({ where: { id }, include: { ticks: true, cash: true } });
  if (!r) throw notFound("Pengerjaan ini tidak ditemukan. Muat ulang halaman.");
  return r;
}
const defOf = (r: Run) => ({ shift: r.shift, stage: r.stage, area: r.area }) as Def;
async function runForWork(id: string, staff: Staff) {
  const r = await prisma.run.findUnique({ where: { id } });
  if (!r) throw notFound("Pengerjaan ini tidak ditemukan. Muat ulang halaman.");
  const work = await assertWork(staff, defOf(r));
  if (r.bizDate !== work.date) throw badRequest("Hari kerja sudah berganti. Pengerjaan ini tidak bisa diubah lagi.");
  if (r.personId && r.personId !== staff.id) throw new HttpError(403, "Ini tugas pribadi orang lain.");
  return work;
}

/** status: "done", "skipped" (wajib alasan), atau "" untuk mengosongkan. Mengirim hal yang sama dua kali tidak berefek. */
export async function tick(staff: Staff, runId: string, taskId: string, body: { status?: unknown; reason?: unknown; at?: unknown }) {
  const { status } = body;
  if (status !== "done" && status !== "skipped" && status !== "") throw badRequest("Status tugas tidak dikenal.");
  const reason = status === "skipped" ? text(body.reason, 160, "Alasan") : null;
  await runForWork(runId, staff);
  await prisma.$transaction(async (tx) => {
    const r = await lockRun(tx, runId);
    if (r.status === "submitted" || r.status === "approved") throw conflict("Area ini sudah dikirim, jadi tidak bisa diubah.");
    const old = r.ticks.find((t) => t.taskId === taskId);
    const at = actionTime(body.at, r.startedAt);
    if (old && old.at > at) return; // centang susulan dari perangkat yang sempat putus: yang lebih baru menang
    if (status === "") return void (await tx.tick.deleteMany({ where: { runId, taskId } }));
    if (old?.done === (status === "done") && old.reason === reason) return;
    const task = await tx.task.findFirst({ where: { id: taskId, ...taskWhere(defOf(r), r.bizDate) } });
    if (!task) throw notFound("Tugas ini sudah tidak ada di daftar. Muat ulang halaman.");
    const data = { title: task.title, done: status === "done", reason, staffId: staff.id, staffName: staff.name, at };
    await tx.tick.upsert({ where: { runId_taskId: { runId, taskId } }, create: { runId, taskId, ...data }, update: data });
  });
}

const supplyIdList = async () => (await cashSupplies()).flatMap((s) => s.items.map((i) => i.id));

export async function saveCash(staff: Staff, runId: string, body: Record<string, unknown>) {
  const { float } = await runForWork(runId, staff);
  const supplyIds = await supplyIdList();
  await prisma.$transaction(async (tx) => {
    const r = await lockRun(tx, runId);
    if (r.area !== "ksr") throw badRequest("Bagian ini bukan kasir.");
    if (r.ownerId !== staff.id) throw new HttpError(403, `Isian kasir hanya bisa diubah ${r.ownerName}.`);
    if (r.status === "submitted" || r.status === "approved") throw conflict("Laporan kasir sudah dikirim, jadi tidak bisa diubah.");
    await writeCash(tx, r, staff, body, float, supplyIds);
  });
}

export async function submitRun(staff: Staff, runId: string) {
  const { times } = await runForWork(runId, staff);
  const supplyIds = await supplyIdList();
  await prisma.$transaction(async (tx) => {
    const r = await lockRun(tx, runId);
    if (FREE_STAGES.includes(r.stage as Stage)) throw badRequest("Bagian ini tidak perlu dikirim.");
    if (r.ownerId !== staff.id) throw new HttpError(403, `Hanya ${r.ownerName} yang bisa mengirim area ini.`);
    if (r.status === "submitted" || r.status === "approved") throw conflict("Area ini sudah dikirim.");
    const tasks = await tasksFor(tx, defOf(r), r.bizDate);
    const left = tasks.filter((t) => !r.ticks.some((x) => x.taskId === t.id)).length;
    if (left) throw badRequest(`${left} tugas belum dicentang atau belum diberi alasan.`);
    if (r.area === "ksr") {
      const missing = cashMissing(r.stage, r.cash && asForm(r.cash), supplyIds);
      if (missing.length) throw badRequest(`Isian kasir belum lengkap: ${missing.join(", ")}.`);
      await syncFromCash(tx, r, staff);
    }
    const now = new Date();
    const { due } = windowOf(r.stage as Stage, r.shift as Shift, times);
    await tx.run.update({
      where: { id: runId },
      // Kirim ulang setelah dikembalikan tidak menghapus tanda terlambat, dan tidak menambahkannya.
      data: { status: "submitted", submittedAt: now, total: r.ticks.length, reviewedBy: null, reviewedAt: null, selfReview: false, confirmedBy: null, ...(r.returns ? {} : { late: due !== null && minOn(r.bizDate, now) > due }) },
    });
  });
}

/** Salah tekan Mulai, selama belum ada tugas yang dicentang. */
export async function cancelRun(staff: Staff, runId: string) {
  await runForWork(runId, staff);
  await prisma.$transaction(async (tx) => {
    const r = await lockRun(tx, runId);
    if (r.ownerId !== staff.id) throw new HttpError(403, `Area ini dimulai ${r.ownerName}.`);
    if (r.status !== "working" || r.ticks.length || r.cash) throw badRequest("Sudah ada tugas yang diisi, jadi tidak bisa dibatalkan.");
    await tx.run.delete({ where: { id: runId } });
  });
}

/** Head yang bertugas mengambil alih, misalnya kalau pengerjanya sudah pulang. */
export async function takeOver(staff: Staff, runId: string) {
  await runForWork(runId, staff);
  if (!isHeadPost(await dutyOf(staff.id))) throw new HttpError(403, "Hanya head yang bertugas yang bisa mengambil alih area.");
  await prisma.$transaction(async (tx) => {
    const r = await lockRun(tx, runId);
    if (r.personId || r.status === "submitted" || r.status === "approved") throw badRequest("Area ini tidak bisa diambil alih.");
    if (r.ownerId === staff.id) return;
    await tx.run.update({ where: { id: runId }, data: { ownerId: staff.id, ownerName: staff.name } });
    await logActivity(tx, staff, { action: "update", entity: "runs", entityId: runId, summary: `Mengambil alih ${runTitle(r)} dari ${r.ownerName}` });
  });
}

// ---------- approval ----------

/** Admin, atau yang bertugas sebagai head di shift itu pada hari itu (walau sudah absen keluar). */
async function canReview(db: Db, staff: Staff, r: { bizDate: string; shift: string }) {
  if (staff.level === "admin") return true;
  const posts = await db.attendance.findMany({ where: { staffId: staff.id, bizDate: r.bizDate, cancelled: false } });
  return posts.some((a) => isHeadPost(a) && covers(a, r.shift));
}

export async function reviewRun(staff: Staff, runId: string, body: { ok?: unknown; note?: unknown }) {
  if (typeof body.ok !== "boolean") throw badRequest("Pilih setujui atau kembalikan.");
  const note = body.ok ? null : text(body.note, 300, "Catatan apa yang kurang");
  await prisma.$transaction(async (tx) => {
    const r = await lockRun(tx, runId);
    if (!(await canReview(tx, staff, r))) throw new HttpError(403, "Kamu harus absen sebagai head di shift ini untuk menilainya.");
    if (r.status !== "submitted") throw conflict("Area ini sudah dinilai orang lain atau belum dikirim.");
    const self = r.ownerId === staff.id;
    await tx.run.update({
      where: { id: runId },
      data: {
        status: body.ok ? "approved" : "returned", reviewedBy: staff.name, reviewedAt: new Date(), reviewNote: note, selfReview: !!body.ok && self,
        ...(body.ok ? {} : { returns: { increment: 1 } }),
      },
    });
    await logActivity(tx, staff, { action: "review", entity: "runs", entityId: runId, summary: `${body.ok ? "Menyetujui" : "Mengembalikan"} ${runTitle(r)} (${r.ownerName}, ${r.bizDate})${note ? `: ${note}` : ""}` });
  });
}

export async function confirmSelfReview(staff: Staff, runId: string) {
  if (staff.level !== "admin") throw new HttpError(403, "Hanya admin yang bisa mengonfirmasi.");
  const { count } = await prisma.run.updateMany({ where: { id: runId, selfReview: true, confirmedBy: null, status: "approved" }, data: { confirmedBy: staff.name } });
  if (!count) throw conflict("Sudah dikonfirmasi atau tidak perlu konfirmasi.");
  await logActivity(prisma, staff, { action: "review", entity: "runs", entityId: runId, summary: "Mengonfirmasi area yang disetujui pengerjanya sendiri" });
}

export async function dashboard(staff: Staff) {
  await requireReviewer(staff);
  const now = new Date();
  await settle(now);
  const date = bizDate(now);
  const since = addDays(date, -7);
  const { times } = await getRules();
  const min = minOn(date, now);
  const [submitted, self, checks, present, diffs, dayNote, pg, sr, place] = await Promise.all([
    prisma.run.findMany({ where: { status: "submitted", bizDate: { gte: since } }, include: { ticks: true, cash: true }, orderBy: { submittedAt: "asc" } }),
    staff.level === "admin" ? prisma.run.findMany({ where: { selfReview: true, confirmedBy: null, status: "approved", bizDate: { gte: since } }, include: { ticks: true } }) : [],
    prisma.attendance.findMany({
      where: { cancelled: false, bizDate: { gte: since }, OR: [{ needsCheck: true }, { extend: "pending", clockOut: null }, { clockOut: null, bizDate: { lt: date } }] },
      include: { staff: { select: { name: true } } }, orderBy: { clockIn: "desc" },
    }),
    prisma.attendance.findMany({ where: { bizDate: date, cancelled: false }, include: { staff: { select: { name: true } } }, orderBy: { clockIn: "asc" } }),
    prisma.run.findMany({
      where: { area: "ksr", status: { in: ["submitted", "approved"] }, bizDate: { gte: since }, cash: { reviewedBy: null, diff: { not: 0 } } }, include: { ticks: true, cash: true },
      orderBy: { submittedAt: "desc" },
    }),
    getDayNote(date), board(date, "pg", true, times, min), board(date, "sr", true, times, min), getPlace(),
  ]);
  const queue = await Promise.all(submitted.map(async (r) => ({ ...toPublicRun(r, true), canReview: await canReview(prisma, staff, r), own: r.ownerId === staff.id })));
  return {
    bizDate: date, isAdmin: staff.level === "admin", placeSet: !!place,
    supplies: (await supplyList()).filter((s) => s.level === "low" || s.level === "empty" || s.due), stock: await currentStock(await activeItems()).then(({ count, needs }) => ({ counted: !!count, needs })),
    ...(await reportTodo(staff)), rounds: await roundsTodo(staff), coffee: await coffeeTodo(), maintenance: await maintenanceTodo(), events: await eventsNow(staff, true, []),
    queue, selfReviews: self.map((r) => toPublicRun(r)), dayNote,
    cashDiffs: diffs.map((r) => ({ ...toPublicRun(r, true), own: r.ownerId === staff.id })),
    attention: checks.map((a) => ({ ...toPublicAttendance(a, now), own: a.staffId === staff.id })),
    present: present.map((a) => toPublicAttendance(a, now)),
    boards: [{ shift: "pg", label: SHIFTS.pg, areas: pg }, { shift: "sr", label: SHIFTS.sr, areas: sr }],
  };
}

// ---------- serah terima ----------

/** Keadaan akhir satu shift menurut checklist dan kasir. */
async function shiftSummary(r: ShiftRef) {
  const { times } = await getRules();
  const [coffee, rounds, reports, stock, areas, cash] = await Promise.all([
    shiftCoffee(r.bizDate, r.shift),
    shiftRounds(r.bizDate, r.shift),
    shiftReports(r.bizDate, r.shift),
    shiftStock(r.bizDate, r.shift),
    board(r.bizDate, r.shift, true, times, minOn(r.bizDate, new Date())),
    prisma.run.findFirst({ where: { ...r, area: "ksr", stage: "tk" }, include: { cash: true } }),
  ]);
  const all = areas.flatMap((a) => a.stages.map((s) => ({ ...s, title: runTitle({ area: a.area, stage: s.stage }) })));
  const filled = (s: (typeof all)[number]) => (s.run ? s.run.done + s.run.skipped.length : 0);
  return {
    coffee, rounds, reports, stock,
    done: all.reduce((n, s) => n + (s.run?.done ?? 0), 0), total: all.reduce((n, s) => n + s.total, 0),
    unfinished: all.filter((s) => !s.run || s.run.status === "working").map((s) => ({ title: s.title, left: s.total - filled(s), total: s.total })),
    returned: all.flatMap((s) => (s.run?.status === "returned" ? [{ title: s.title, note: s.run.reviewNote }] : [])),
    skipped: all.flatMap((s) => (s.run?.skipped ?? []).map((x) => ({ ...x, area: s.title }))),
    cash: cash?.cash && cash.status !== "working" ? { diff: cash.cash.diff, note: cash.cash.note, change: cash.cash.change } : null,
  };
}

/** Serah terima yang diterima shift ini, dan yang sedang ditulis untuk shift berikutnya. */
export async function handoverPage(staff: Staff, q: { shift?: unknown }) {
  const duty = await requireDuty(staff.id);
  const shift = (q.shift === "pg" || q.shift === "sr" ? q.shift : "") as Shift;
  if (!covers(duty, shift)) throw new HttpError(403, "Kamu tidak bertugas di shift ini.");
  const own = { bizDate: duty.bizDate, shift };
  const prev = await previousShift(own);
  return {
    shift, shiftLabel: SHIFTS[shift], isHead: isHeadPost(duty), needRead: !!(await unread(staff.id, duty, shift)),
    from: prev && { ...refLabel(prev), ...(await readNotes(prev)), summary: await shiftSummary(prev) },
    own: { ...(await readNotes(own)), summary: await shiftSummary(own) },
  };
}
