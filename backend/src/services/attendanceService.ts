import type { Attendance, Device, Prisma, Staff } from "@prisma/client";
import prisma from "../prismaClient";
import {
  JOB_HOURS, POSITIONS, TIME, atMin, bizDate, checkInBlock, hhmm, isDate, isLate, isShiftLocked, minOn, parseBizTime, shiftsOf, workMinutes,
  type JobHour, type Period, type Position, type Shift,
} from "../engine/rules";
import { cycleMonth, cycleOf, monthRange } from "../engine/raport";
import { HttpError, badRequest, conflict, notFound } from "../lib/httpError";
import { type Changes, logActivity } from "../lib/activity";
import { text } from "../lib/validate";
import { checkPin } from "./authService";
import { checkPresence } from "./locationService";

type Db = Prisma.TransactionClient;
const HEAD_POSITIONS = ["hb", "hp"];
export const asPeriod = (a: Attendance) => a as unknown as Period;
export const covers = (a: Attendance, shift: string, now = new Date()) => shiftsOf(asPeriod(a), now).includes(shift as Shift);
export const isHeadPost = (a: Attendance | null | undefined) => !!a && HEAD_POSITIONS.includes(a.position);

/** Absen masuk, lanjut shift, dan koreksi berjalan satu per satu supaya cek "sudah ada head" tidak balapan. */
const lock = (tx: Db) => tx.$executeRaw`SELECT pg_advisory_xact_lock(4200, 2)`;

/**
 * Menutup shift pagi yang lupa absen keluar pada jam 16.00. Dipanggil setiap data absen dibaca,
 * jadi tidak butuh tugas terjadwal. Pengajuan lanjut yang belum dijawab dibiarkan terbuka.
 */
export async function settle(now = new Date()) {
  const open = await prisma.attendance.findMany({ where: { clockOut: null, cancelled: false, jobHour: "pg", extend: { in: ["none", "rejected"] } } });
  for (const a of open) {
    const at = atMin(a.bizDate, TIME.morningLock);
    if (now < at) continue;
    await prisma.attendance.updateMany({
      where: { id: a.id, clockOut: null, cancelled: false, extend: { in: ["none", "rejected"] } },
      data: { clockOut: at, autoOut: true, version: { increment: 1 } },
    });
  }
}

/** Absen yang masih terbuka pada hari kerja ini. */
export async function dutyOf(staffId: string, db: Db = prisma, now = new Date()) {
  return db.attendance.findFirst({ where: { staffId, bizDate: bizDate(now), clockOut: null, cancelled: false } });
}
export async function requireDuty(staffId: string) {
  await settle();
  const a = await dutyOf(staffId);
  if (!a) throw new HttpError(403, "Absen masuk dulu.");
  return a;
}

async function headOnDuty(db: Db, date: string, shift: Shift | null, exceptStaffId: string, now: Date) {
  const rows = await db.attendance.findMany({ where: { bizDate: date, clockOut: null, cancelled: false, position: { in: HEAD_POSITIONS }, NOT: { staffId: exceptStaffId } } });
  return rows.some((a) => !shift || covers(a, shift, now));
}

/** Pilihan posisi untuk staf ini. Head pengganti hanya saat belum ada head di shift itu. */
async function positionsFor(db: Db, staff: Staff, shift: Shift, now: Date): Promise<Position[]> {
  const out: Position[] = [];
  if (staff.level === "head") out.push("hb");
  else if (staff.canSubHead && !(await headOnDuty(db, bizDate(now), shift, staff.id, now))) out.push("hp");
  return [...out, "br", "rn", "ks"];
}
const firstShift = (job: JobHour, min: number): Shift => (job === "sr" || (job !== "pg" && min >= JOB_HOURS.sr.start) ? "sr" : "pg");

export async function checkInOptions(staff: Staff) {
  const now = new Date();
  const min = minOn(bizDate(now), now);
  const jobs = await Promise.all((Object.keys(JOB_HOURS) as JobHour[]).map(async (id) => ({
    id, label: JOB_HOURS[id].label, hours: `${hhmm(JOB_HOURS[id].start)} sampai ${hhmm(JOB_HOURS[id].end)}`,
    block: checkInBlock(id, min), late: isLate(id, min), start: JOB_HOURS[id].start,
    positions: (await positionsFor(prisma, staff, firstShift(id, min), now)).map((p) => ({ id: p, label: POSITIONS[p] })),
  })));
  return jobs;
}

export async function checkIn(staff: Staff, device: Device, body: { jobHour?: unknown; position?: unknown; location?: unknown }) {
  if (staff.level === "admin") throw new HttpError(403, "Akun admin tidak absen.");
  if (typeof body.jobHour !== "string" || !Object.hasOwn(JOB_HOURS, body.jobHour)) throw badRequest("Pilih jam kerja.");
  const job = body.jobHour as JobHour;
  const presence = await checkPresence(device, body.location);
  const now = new Date();
  const date = bizDate(now);
  const min = minOn(date, now);
  const block = checkInBlock(job, min);
  if (block) throw badRequest(`Absen ${JOB_HOURS[job].label}: ${block.toLowerCase()}.`);
  return prisma.$transaction(async (tx) => {
    await lock(tx);
    if (await dutyOf(staff.id, tx, now)) throw conflict("Kamu sudah absen masuk.");
    const position = body.position as Position;
    if (!(await positionsFor(tx, staff, firstShift(job, min), now)).includes(position)) throw badRequest("Posisi ini tidak bisa dipilih. Muat ulang lalu pilih lagi.");
    const a = await tx.attendance.create({
      data: {
        staffId: staff.id, bizDate: date, jobHour: job, position, clockIn: now, late: isLate(job, min),
        inCheck: presence.check, inMeters: presence.meters, needsCheck: !presence.trusted,
      },
    });
    await logActivity(tx, staff, { action: "create", entity: "attendances", entityId: a.id, summary: `Absen masuk ${JOB_HOURS[job].label}, ${POSITIONS[position]}` });
    return a;
  });
}

async function confirmPin(staff: Staff, pin: unknown) {
  if (typeof pin !== "string" || !(await checkPin(staff.id, pin))) throw badRequest("PIN salah.");
}

export async function checkOut(staff: Staff, device: Device, body: { pin?: unknown; location?: unknown }) {
  const a = await requireDuty(staff.id);
  await confirmPin(staff, body.pin);
  const presence = await checkPresence(device, body.location);
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.attendance.updateMany({
      where: { id: a.id, clockOut: null, cancelled: false },
      data: {
        clockOut: new Date(), outCheck: presence.check, outMeters: presence.meters, version: { increment: 1 },
        // Keluar dari tempat yang tidak jelas perlu dicek lagi walau masuknya sudah dikonfirmasi.
        ...(presence.trusted ? {} : { needsCheck: true, checkedBy: null }),
        ...(a.extend === "pending" ? { extend: "none" as const } : {}),
      },
    });
    if (!count) throw conflict("Absen ini sudah ditutup. Muat ulang halaman.");
    await logActivity(tx, staff, { action: "update", entity: "attendances", entityId: a.id, summary: "Absen keluar" });
  });
}

/** Salah pilih shift atau posisi. Hanya selama belum mengerjakan tugas apa pun. */
export async function cancelCheckIn(staff: Staff, body: { pin?: unknown }) {
  const a = await requireDuty(staff.id);
  await confirmPin(staff, body.pin);
  await prisma.$transaction(async (tx) => {
    const worked = (await tx.tick.count({ where: { staffId: staff.id, run: { bizDate: a.bizDate }, at: { gte: a.clockIn } } }))
      || (await tx.run.count({ where: { ownerId: staff.id, bizDate: a.bizDate, personId: "", startedAt: { gte: a.clockIn } } }));
    if (worked) throw badRequest("Kamu sudah mengerjakan tugas di absen ini, jadi tidak bisa dibatalkan. Pakai Absen keluar.");
    const { count } = await tx.attendance.updateMany({ where: { id: a.id, clockOut: null, cancelled: false }, data: { cancelled: true, version: { increment: 1 } } });
    if (!count) throw conflict("Absen ini sudah ditutup. Muat ulang halaman.");
    await logActivity(tx, staff, { action: "delete", entity: "attendances", entityId: a.id, summary: "Membatalkan absen masuk" });
  });
}

export const canExtend = (a: Attendance, now = new Date()) =>
  a.jobHour === "pg" && a.extend === "none" && !a.clockOut && minOn(a.bizDate, now) >= TIME.switchAt && !isShiftLocked("pg", minOn(a.bizDate, now));

export async function requestExtend(staff: Staff) {
  const a = await requireDuty(staff.id);
  if (!canExtend(a)) throw badRequest(`Lanjut ke sore hanya untuk shift pagi, jam ${hhmm(TIME.switchAt)} sampai ${hhmm(TIME.morningLock)}.`);
  const { count } = await prisma.attendance.updateMany({ where: { id: a.id, extend: "none", clockOut: null, cancelled: false }, data: { extend: "pending", version: { increment: 1 } } });
  if (!count) throw conflict("Data absen baru saja berubah. Muat ulang halaman.");
  await logActivity(prisma, staff, { action: "update", entity: "attendances", entityId: a.id, summary: "Mengajukan lanjut ke shift sore" });
}

// ---------- pemeriksa: head yang bertugas dan admin ----------

/** Admin, akun head, atau head pengganti yang sedang bertugas. */
export async function isReviewer(staff: Staff) {
  return staff.level === "admin" || staff.level === "head" || isHeadPost(await dutyOf(staff.id));
}
export async function requireReviewer(staff: Staff) {
  if (!(await isReviewer(staff))) throw new HttpError(403, "Hanya head atau admin yang bisa melakukan ini.");
}

const withStaff = { staff: { select: { name: true } } } as const;
async function find(db: Db, id: string) {
  const a = await db.attendance.findUnique({ where: { id }, include: withStaff });
  if (!a || a.cancelled) throw notFound("Absen tidak ditemukan.");
  return a;
}

export async function decideExtend(id: string, ok: unknown, actor: Staff) {
  if (typeof ok !== "boolean") throw badRequest("Pilih setuju atau tolak.");
  await requireReviewer(actor);
  await prisma.$transaction(async (tx) => {
    await lock(tx);
    const a = await find(tx, id);
    // Head hanya boleh memutuskan pengajuannya sendiri kalau tidak ada head lain yang bertugas.
    if (a.staffId === actor.id && (await headOnDuty(tx, a.bizDate, null, actor.id, new Date()))) throw new HttpError(403, "Minta head lain yang memutuskan pengajuanmu.");
    const { count } = await tx.attendance.updateMany({
      where: { id, extend: "pending", clockOut: null },
      data: { extend: ok ? "ok" : "rejected", extendBy: actor.name, version: { increment: 1 } },
    });
    if (!count) throw conflict("Pengajuan ini sudah diputuskan.");
    await logActivity(tx, actor, { action: "update", entity: "attendances", entityId: id, summary: `${ok ? "Menyetujui" : "Menolak"} ${a.staff.name} lanjut ke shift sore` });
  });
}

export async function confirmPresence(id: string, actor: Staff) {
  await requireReviewer(actor);
  const a = await find(prisma, id);
  if (a.staffId === actor.id) throw new HttpError(403, "Absen sendiri harus dikonfirmasi orang lain.");
  const { count } = await prisma.attendance.updateMany({ where: { id, needsCheck: true }, data: { needsCheck: false, checkedBy: actor.name, version: { increment: 1 } } });
  if (!count) throw conflict("Absen ini sudah dikonfirmasi.");
  await logActivity(prisma, actor, { action: "update", entity: "attendances", entityId: id, summary: `Mengonfirmasi lokasi absen ${a.staff.name} ${a.bizDate}` });
}

export async function fixAttendance(id: string, body: { clockIn?: unknown; clockOut?: unknown; reason?: unknown; version?: unknown }, actor: Staff) {
  if (actor.level !== "admin" && actor.level !== "head") throw new HttpError(403, "Hanya head atau admin yang bisa memperbaiki absensi.");
  const reason = text(body.reason, 120, "Alasan");
  await settle();
  await prisma.$transaction(async (tx) => {
    await lock(tx);
    const a = await find(tx, id);
    if (a.staffId === actor.id) throw new HttpError(403, "Absen sendiri harus diperbaiki head lain atau admin.");
    if (a.version !== body.version) throw conflict("Absen ini baru saja berubah. Muat ulang lalu coba lagi.");
    const now = new Date();
    const oldIn = minOn(a.bizDate, a.clockIn);
    const oldOut = a.clockOut ? minOn(a.bizDate, a.clockOut) : null;
    const inMin = body.clockIn === undefined ? oldIn : parseBizTime(body.clockIn);
    const outMin = body.clockOut === undefined || body.clockOut === "" ? oldOut : parseBizTime(body.clockOut);
    if (inMin === null || (body.clockOut && outMin === null)) throw badRequest("Jam harus berformat JJ:MM.");
    if (outMin !== null && outMin <= inMin) throw badRequest("Jam keluar harus setelah jam masuk.");
    if (atMin(a.bizDate, outMin ?? inMin) > now) throw badRequest("Jam tidak boleh di masa depan.");
    const changes: Changes = {};
    if (inMin !== oldIn) changes["Jam masuk"] = [hhmm(oldIn), hhmm(inMin)];
    if (outMin !== oldOut) changes["Jam keluar"] = [oldOut === null ? "-" : hhmm(oldOut), hhmm(outMin!)];
    if (!Object.keys(changes).length) throw badRequest("Belum ada jam yang diubah.");
    await tx.attendance.update({
      where: { id },
      data: {
        ...(inMin !== oldIn ? { clockIn: atMin(a.bizDate, inMin), late: isLate(a.jobHour as JobHour, inMin) } : {}),
        ...(outMin !== oldOut ? { clockOut: atMin(a.bizDate, outMin!), autoOut: false, ...(a.extend === "pending" ? { extend: "none" as const } : {}) } : {}),
        fixNote: `${reason} (${actor.name})`, version: { increment: 1 },
      },
    });
    await logActivity(tx, actor, { action: "update", entity: "attendances", entityId: id, summary: `Memperbaiki absen ${a.staff.name} ${a.bizDate}: ${reason}`, changes });
  });
}

export function toPublicAttendance(a: Attendance & { staff?: { name: string } }, now = new Date()) {
  const out = a.clockOut ? minOn(a.bizDate, a.clockOut) : null;
  return {
    id: a.id, staffId: a.staffId, name: a.staff?.name, bizDate: a.bizDate, version: a.version,
    job: JOB_HOURS[a.jobHour as JobHour].label, position: POSITIONS[a.position as Position], isHead: isHeadPost(a), isCashier: a.position === "ks",
    clockIn: hhmm(minOn(a.bizDate, a.clockIn)), clockOut: out === null ? null : hhmm(out), minutes: workMinutes(a),
    shifts: shiftsOf(asPeriod(a), now), late: a.late, autoOut: a.autoOut, extend: a.extend, extendBy: a.extendBy,
    // Lupa absen keluar: masih terbuka padahal harinya sudah berganti.
    forgotOut: out === null && a.bizDate < bizDate(now),
    inCheck: a.inCheck, inMeters: a.inMeters, outCheck: a.outCheck, outMeters: a.outMeters, needsCheck: a.needsCheck, checkedBy: a.checkedBy, fixNote: a.fixNote,
  };
}

/** Rekap satu bulan, atau satu siklus tanggal 29 sampai 28. Staf hanya melihat miliknya; head dan admin melihat semua atau satu orang. */
export async function monthReport(staff: Staff, q: { month?: unknown; staffId?: unknown; cycle?: unknown }) {
  const today = bizDate(new Date());
  const cycle = q.cycle === "1";
  const month = typeof q.month === "string" && isDate(`${q.month}-01`) ? q.month : cycle ? cycleMonth(today) : today.slice(0, 7);
  const { from, to } = cycle ? cycleOf(month) : monthRange(month);
  const all = staff.level === "admin" || staff.level === "head";
  const staffId = all ? (typeof q.staffId === "string" && q.staffId ? q.staffId : undefined) : staff.id;
  await settle();
  const rows = await prisma.attendance.findMany({
    where: { bizDate: { gte: from, lte: to }, cancelled: false, staffId },
    include: withStaff, orderBy: [{ bizDate: "desc" }, { clockIn: "desc" }],
  });
  const sum = new Map<string, { staffId: string; name: string; days: Set<string>; minutes: number; late: number; open: number; check: number }>();
  for (const a of rows) {
    const s = sum.get(a.staffId) ?? { staffId: a.staffId, name: a.staff.name, days: new Set(), minutes: 0, late: 0, open: 0, check: 0 };
    s.days.add(a.bizDate);
    s.minutes += workMinutes(a) ?? 0;
    if (a.late) s.late++;
    if (!a.clockOut) s.open++;
    if (a.needsCheck) s.check++;
    sum.set(a.staffId, s);
  }
  return {
    month, from, to, last: cycle ? cycleMonth(today) : today.slice(0, 7), canFix: all,
    summary: [...sum.values()].map((s) => ({ ...s, days: s.days.size })).sort((a, b) => a.name.localeCompare(b.name)),
    rows: rows.map((a) => toPublicAttendance(a)),
    staff: all ? await prisma.staff.findMany({ where: { NOT: { level: "admin" } }, select: { id: true, name: true }, orderBy: { name: "asc" } }) : [],
  };
}
