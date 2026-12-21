// Cek keliling, refill perlengkapan, dan istirahat shift sore.

import { randomUUID } from "crypto";
import { Prisma, type Attendance, type PatrolCheck, type Refill, type Staff } from "@prisma/client";
import prisma from "../prismaClient";
import { AREAS, SHIFTS, addDays, bizDate, hhmm, minOn, parseBizTime, shiftsOf, type Shift } from "../engine/rules";
import { DEFAULT_ROUNDS, ROUND_AREAS, restBlock, shiftOfMinute, slotStatus, type AreaConfig, type RoundConfig } from "../engine/rounds";
import { HttpError, badRequest, conflict, notFound } from "../lib/httpError";
import { type Changes, logActivity } from "../lib/activity";
import { text } from "../lib/validate";
import { asPeriod, covers, dutyOf, isHeadPost, isReviewer, requireDuty, requireReviewer } from "./attendanceService";
import { getDayNote } from "./settingsService";

const KEY = "rounds";
const BAR_POSTS = ["hb", "hp", "br"];
const MISPRESS_MS = 2 * 60_000;
type Db = Prisma.TransactionClient;

// ---------- pengaturan ----------

export async function getRounds(): Promise<RoundConfig> {
  const v = (await prisma.setting.findUnique({ where: { key: KEY } }))?.value as unknown as RoundConfig | undefined;
  return v ? { ...DEFAULT_ROUNDS, ...v, areas: { ...DEFAULT_ROUNDS.areas, ...v.areas } } : DEFAULT_ROUNDS;
}

const list = (v: unknown, label: string) => {
  if (!Array.isArray(v) || v.length > 30) throw badRequest(`${label} maksimal 30 baris.`);
  const l = v.map((x) => text(x, 60)).filter(Boolean);
  return l.filter((x, i) => l.findIndex((y) => y.toLowerCase() === x.toLowerCase()) === i);
};
const whole = (v: unknown, min: number, max: number, label: string) => {
  if (!Number.isInteger(v) || (v as number) < min || (v as number) > max) throw badRequest(`${label} harus ${min} sampai ${max}.`);
  return v as number;
};
const clock = (v: unknown, label: string) => {
  const m = parseBizTime(v);
  if (m === null) throw badRequest(`${label} harus berformat JJ:MM.`);
  return m;
};

export async function setRounds(body: Record<string, unknown>, staff: Staff) {
  const input = (body.areas ?? {}) as Record<string, Record<string, unknown> | undefined>;
  const rest = (body.rest ?? {}) as Record<string, unknown>;
  const onTime = whole(body.onTime, 5, 180, "Batas tepat waktu");
  const areas: Record<string, AreaConfig> = {};
  for (const a of ROUND_AREAS) {
    const x = input[a] ?? {};
    if (!Array.isArray(x.times) || x.times.length > 12) throw badRequest("Jadwal keliling maksimal 12 jam per area.");
    areas[a] = {
      times: [...new Set(x.times.map((t) => clock(t, "Jam keliling")))].sort((p, q) => p - q), perShift: whole(x.perShift, 0, 10, "Cek head per shift"),
      issues: list(x.issues, "Jenis temuan"), refill: list(x.refill, "Barang refill"),
    };
  }
  const next = {
    onTime, until: whole(body.until, onTime, 240, "Batas masih bisa diisi"), areas,
    rest: { opens: clock(rest.opens, "Jam istirahat"), minutes: whole(rest.minutes, 5, 120, "Lama istirahat") },
  };
  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(4200, 7)`;
    const old = await getRounds();
    if (old.version !== body.version) throw conflict("Pengaturan ini baru saja diubah admin lain. Muat ulang lalu cek lagi.");
    const show = (c: Omit<RoundConfig, "version">) => ({
      "Batas tepat waktu": c.onTime, "Batas masih bisa diisi": c.until, "Jam istirahat": hhmm(c.rest.opens), "Lama istirahat": c.rest.minutes,
      ...Object.fromEntries(ROUND_AREAS.flatMap((a) => [
        [`${AREAS[a]}: jam`, c.areas[a].times.map(hhmm).join(", ") || "-"], [`${AREAS[a]}: cek head per shift`, c.areas[a].perShift],
        [`${AREAS[a]}: temuan`, c.areas[a].issues.join(", ") || "-"], [`${AREAS[a]}: refill`, c.areas[a].refill.join(", ") || "-"],
      ])),
    }) as Record<string, unknown>;
    const [was, now] = [show(old), show(next)];
    const changes: Changes = Object.fromEntries(Object.keys(now).filter((k) => was[k] !== now[k]).map((k) => [k, [was[k], now[k]]]));
    if (!Object.keys(changes).length) return;
    const value = { ...next, version: old.version + 1 } as unknown as Prisma.InputJsonObject;
    await tx.setting.upsert({ where: { key: KEY }, create: { key: KEY, value }, update: { value } });
    await logActivity(tx, staff, { action: "update", entity: "settings", summary: "Mengubah cek keliling, refill, atau istirahat", changes });
  });
}

// ---------- cek keliling ----------

function checkView(c: PatrolCheck, staff?: Staff, reviewer = false) {
  return {
    id: c.id, area: c.area, areaLabel: AREAS[c.area], bizDate: c.bizDate, time: hhmm(c.slot ?? minOn(c.bizDate, c.at)), ok: c.ok, issues: c.issues as string[], note: c.note, late: c.late,
    by: c.staffName, at: hhmm(minOn(c.bizDate, c.at)), fixedBy: c.fixedBy, fixedAt: c.fixedAt && hhmm(minOn(c.bizDate, c.fixedAt)),
    canDelete: !!staff && !c.fixedAt && (reviewer || (c.staffId === staff.id && c.bizDate === bizDate(new Date()))),
  };
}

/** Jadwal satu hari beserta hasilnya. Hari libur tidak punya jadwal, tetapi catatan yang ada tetap tampil. */
async function daySlots(date: string, c: RoundConfig, min: number) {
  const [checks, note] = await Promise.all([prisma.patrolCheck.findMany({ where: { bizDate: date, cancelled: false }, orderBy: { at: "asc" } }), getDayNote(date)]);
  const planned = note?.closed ? [] : ROUND_AREAS.flatMap((area) => c.areas[area].times.map((slot) => ({ area, slot })));
  const extra = checks.filter((x) => x.slot !== null && !planned.some((p) => p.area === x.area && p.slot === x.slot)).map((x) => ({ area: x.area, slot: x.slot! }));
  const slots = [...planned, ...extra].sort((a, b) => a.slot - b.slot || ROUND_AREAS.indexOf(a.area) - ROUND_AREAS.indexOf(b.area)).map((s) => {
    const check = checks.find((x) => x.area === s.area && x.slot === s.slot) ?? null;
    return { ...s, shift: shiftOfMinute(s.slot), check, status: check ? ("done" as const) : slotStatus(s.slot, min, c) };
  });
  return { checks, slots, closed: !!note?.closed };
}

const openFindings = () => prisma.patrolCheck.findMany({ where: { ok: false, fixedAt: null, cancelled: false }, orderBy: { at: "asc" } });

export async function roundsPage(staff: Staff) {
  const now = new Date();
  const date = bizDate(now);
  const min = minOn(date, now);
  const [c, duty, reviewer, findings, refills] = await Promise.all([getRounds(), dutyOf(staff.id), isReviewer(staff), openFindings(), prisma.refill.findMany({ where: { bizDate: date } })]);
  const { checks, slots } = await daySlots(date, c, min);
  const head = isHeadPost(duty);
  const shift = shiftOfMinute(min);
  const view = (x: PatrolCheck) => checkView(x, staff, reviewer);
  const shifts = duty ? shiftsOf(asPeriod(duty), now) : reviewer ? [shift] : [];
  return {
    bizDate: date, onDuty: !!duty, isHead: head, reviewer,
    rounds: [...new Set(slots.map((s) => s.slot))].map((slot) => {
      const l = slots.filter((s) => s.slot === slot);
      const left = l.filter((s) => !s.check);
      return {
        slot, time: hhmm(slot), onTime: hhmm(slot + c.onTime), until: hhmm(slot + c.until), done: l.length - left.length, total: l.length, status: left.length ? slotStatus(slot, min, c) : "done",
        areas: l.map((s) => ({ area: s.area, label: AREAS[s.area], status: s.status, check: s.check && view(s.check), canFill: !!duty && !s.check && (s.status === "open" || s.status === "late" || (s.status === "missed" && head)) })),
      };
    }),
    headChecks: ROUND_AREAS.filter((a) => c.areas[a].perShift).map((area) => {
      const l = checks.filter((x) => x.area === area && x.slot === null && x.shift === shift);
      return { area, label: AREAS[area], shiftLabel: SHIFTS[shift], minimum: c.areas[area].perShift, checks: l.map(view), canFill: head };
    }),
    issues: Object.fromEntries(ROUND_AREAS.map((a) => [a, c.areas[a].issues])), findings: findings.map(view), canFix: !!duty || reviewer,
    refill: shifts.map((s) => ({ shift: s, label: SHIFTS[s], canFill: !!duty, areas: refillBoard(c, refills.filter((r) => r.shift === s), date) })),
  };
}

export async function addCheck(staff: Staff, b: Record<string, unknown>) {
  const duty = await requireDuty(staff.id);
  const c = await getRounds();
  const { area } = b;
  if (typeof area !== "string" || !ROUND_AREAS.includes(area)) throw badRequest("Area tidak dikenal.");
  if (typeof b.ok !== "boolean") throw badRequest("Pilih rapi atau ada temuan.");
  const head = isHeadPost(duty);
  const now = new Date();
  const min = minOn(duty.bizDate, now);
  let slot: number | null = null;
  let late = false;
  if (b.slot === null) {
    if (!c.areas[area].perShift) throw badRequest("Area ini dicek menurut jadwal.");
    if (!head) throw new HttpError(403, "Cek ini khusus head yang bertugas.");
  } else {
    slot = b.slot as number;
    if (!c.areas[area].times.includes(slot)) throw badRequest("Jadwal keliling ini sudah berubah. Muat ulang halaman.");
    const st = slotStatus(slot, min, c);
    if (st === "soon") throw badRequest(`Cek keliling ini dibuka jam ${hhmm(slot)}.`);
    if (st === "missed" && !head) throw new HttpError(403, "Waktunya sudah lewat. Minta head mengisi susulan.");
    late = st !== "open";
  }
  const issues = !b.ok && Array.isArray(b.issues) ? c.areas[area].issues.filter((i) => (b.issues as unknown[]).includes(i)) : [];
  const note = text(b.note, 200);
  if (!b.ok && !issues.length && !note) throw badRequest("Pilih jenis temuan atau tulis catatan.");
  if (slot === null && (await prisma.patrolCheck.count({ where: { area, slot: null, staffId: staff.id, cancelled: false, at: { gt: new Date(now.getTime() - 60_000) } } }))) throw conflict("Cek ini baru saja kamu catat.");
  try {
    await prisma.patrolCheck.create({
      data: { bizDate: duty.bizDate, area, slot, key: slot === null ? randomUUID() : String(slot), shift: shiftOfMinute(slot ?? min), ok: b.ok, issues, note, late, staffId: staff.id, staffName: staff.name, at: now },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw conflict("Area ini baru saja dicek orang lain.");
    throw e;
  }
}

const findCheck = async (id: string) => {
  const c = await prisma.patrolCheck.findUnique({ where: { id } });
  if (!c || c.cancelled) throw notFound("Catatan keliling ini tidak ditemukan.");
  return c;
};
const checkText = (c: PatrolCheck) => [...(c.issues as string[]), c.note].filter(Boolean).join(", ");

export async function fixCheck(staff: Staff, id: string) {
  if (!(await isReviewer(staff))) await requireDuty(staff.id);
  const c = await findCheck(id);
  const { count } = await prisma.patrolCheck.updateMany({ where: { id, ok: false, fixedAt: null, cancelled: false }, data: { fixedAt: new Date(), fixedBy: staff.name } });
  if (!count) throw conflict("Temuan ini sudah dibenahi.");
  await logActivity(prisma, staff, { action: "update", entity: "patrol_checks", entityId: id, summary: `Membenahi temuan ${AREAS[c.area]}: ${checkText(c)}` });
}

/** Salah tekan. Jadwalnya terbuka lagi karena kunci uniknya ikut diganti. */
export async function cancelCheck(staff: Staff, id: string) {
  const c = await findCheck(id);
  if (!checkView(c, staff, await isReviewer(staff)).canDelete) throw new HttpError(403, "Hanya pencatatnya di hari yang sama, head, atau admin yang bisa menghapus, selama temuannya belum dibenahi.");
  await prisma.$transaction([
    prisma.patrolCheck.update({ where: { id }, data: { cancelled: true, key: `batal-${id}` } }),
    logActivity(prisma, staff, { action: "delete", entity: "patrol_checks", entityId: id, summary: `Menghapus cek keliling ${AREAS[c.area]} ${hhmm(c.slot ?? minOn(c.bizDate, c.at))} (${c.staffName}, ${c.bizDate})` }),
  ]);
}

// ---------- refill ----------

/** Baris dengan item kosong berarti "area ini sudah dicek". */
function refillBoard(c: RoundConfig, rows: Refill[], date: string) {
  const mark = (r?: Refill) => (r ? { by: r.staffName, at: hhmm(minOn(date, r.at)) } : null);
  return ROUND_AREAS.filter((a) => c.areas[a].refill.length).map((area) => {
    const here = rows.filter((r) => r.area === area);
    return { area, label: AREAS[area], checked: mark(here.find((r) => !r.item)), items: c.areas[area].refill.map((name) => ({ name, filled: mark(here.find((r) => r.item === name)) })) };
  });
}

export async function setRefill(staff: Staff, b: Record<string, unknown>) {
  const duty = await requireDuty(staff.id);
  const { area, shift, item, on } = b;
  if (shift !== "pg" && shift !== "sr") throw badRequest("Pilih shift.");
  if (!covers(duty, shift)) throw new HttpError(403, `Kamu tidak bertugas di shift ${SHIFTS[shift].toLowerCase()}.`);
  const c = await getRounds();
  if (typeof area !== "string" || !ROUND_AREAS.includes(area) || typeof item !== "string" || (item ? !c.areas[area].refill.includes(item) : !c.areas[area].refill.length)) throw badRequest("Daftar refill sudah berubah. Muat ulang halaman.");
  if (typeof on !== "boolean") throw badRequest("Status refill tidak dikenal.");
  const key = { bizDate: duty.bizDate, shift, area, item };
  if (!on) return void (await prisma.refill.deleteMany({ where: key }));
  await prisma.refill.createMany({ data: { ...key, staffId: staff.id, staffName: staff.name, at: new Date() }, skipDuplicates: true });
}

// ---------- istirahat ----------

type Present = Attendance & { staff: { name: string }; rest: { startedAt: Date; endedAt: Date | null; allowedBy: string | null } | null };
const evening = async (db: Db, date: string, now: Date): Promise<Present[]> =>
  (await db.attendance.findMany({ where: { bizDate: date, clockOut: null, cancelled: false }, include: { staff: { select: { name: true } }, rest: true }, orderBy: { clockIn: "asc" } })).filter((a) => covers(a, "sr", now));
const resting = (a: Present) => !!a.rest && !a.rest.endedAt;
const blockFor = (a: Present, all: Present[], c: RoundConfig, min: number) =>
  restBlock({ atBar: BAR_POSTS.includes(a.position), taken: !!a.rest, guards: all.filter((x) => x.id !== a.id && BAR_POSTS.includes(x.position) && !resting(x)).length, now: min, opens: c.rest.opens, opensText: hhmm(c.rest.opens) });

/** Kartu istirahat untuk yang bertugas sore. null = tidak perlu ditampilkan. */
export async function restView(staff: Staff, duty: Attendance | null) {
  const now = new Date();
  if (!duty || !covers(duty, "sr", now)) return null;
  const c = await getRounds();
  const min = minOn(duty.bizDate, now);
  const all = await evening(prisma, duty.bizDate, now);
  const mine = all.find((a) => a.id === duty.id);
  if (!mine || (min < c.rest.opens && !all.some((a) => a.rest))) return null;
  const person = (a: Present) => {
    const used = a.rest ? Math.floor(((a.rest.endedAt ?? now).getTime() - a.rest.startedAt.getTime()) / 60_000) : 0;
    return {
      id: a.id, name: a.staff.name, state: !a.rest ? "none" : a.rest.endedAt ? "done" : "resting", from: a.rest && hhmm(minOn(a.bizDate, a.rest.startedAt)), to: a.rest?.endedAt ? hhmm(minOn(a.bizDate, a.rest.endedAt)) : null,
      minutes: used, left: c.rest.minutes - used, allowedBy: a.rest?.allowedBy ?? null, block: blockFor(a, all, c, min),
    };
  };
  const reviewer = await isReviewer(staff);
  return { minutes: c.rest.minutes, me: person(mine), others: all.filter((a) => a.id !== mine.id).map((a) => ({ ...person(a), canAllow: reviewer && !a.rest && min >= c.rest.opens })) };
}

/** `attendanceId` diisi saat head mengizinkan orang lain walau penjaga bar kurang. */
export async function startRest(staff: Staff, b: { attendanceId?: unknown }) {
  const now = new Date();
  const other = typeof b.attendanceId === "string" ? b.attendanceId : "";
  if (other) await requireReviewer(staff);
  const duty = other ? null : await requireDuty(staff.id);
  const c = await getRounds();
  const date = bizDate(now);
  const min = minOn(date, now);
  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(4200, 6)`; // dua orang bar tidak bisa mulai bersamaan
    const all = await evening(tx, date, now);
    const a = all.find((x) => x.id === (other || duty!.id));
    if (!a) throw badRequest(other ? "Orang ini sedang tidak bertugas sore." : "Istirahat ini untuk yang bertugas sore.");
    if (other && a.staffId === staff.id) throw new HttpError(403, "Izin untukmu sendiri harus dari head lain atau admin.");
    const why = blockFor(a, all, c, min);
    if (why && (!other || a.rest || min < c.rest.opens)) throw badRequest(why);
    const allowedBy = other ? staff.name : null;
    await tx.rest.create({ data: { attendanceId: a.id, startedAt: now, allowedBy } });
    if (other) await logActivity(tx, staff, { action: "create", entity: "rests", entityId: a.id, summary: `Mengizinkan ${a.staff.name} istirahat${why ? " walau penjaga bar kurang" : ""}` });
  });
}

/** Selesai dalam 2 menit dianggap salah tekan, jadi jatahnya kembali. */
export async function endRest(staff: Staff) {
  const duty = await requireDuty(staff.id);
  const rest = await prisma.rest.findUnique({ where: { attendanceId: duty.id } });
  if (!rest || rest.endedAt) throw conflict("Kamu sedang tidak istirahat.");
  const now = new Date();
  if (now.getTime() - rest.startedAt.getTime() < MISPRESS_MS) await prisma.rest.deleteMany({ where: { attendanceId: duty.id, endedAt: null } });
  else await prisma.rest.updateMany({ where: { attendanceId: duty.id, endedAt: null }, data: { endedAt: now } });
}

// ---------- untuk halaman lain ----------

/** Ringkasan di halaman Tugas. */
export async function roundsBrief() {
  const now = new Date();
  const date = bizDate(now);
  const min = minOn(date, now);
  const c = await getRounds();
  const [{ slots }, findings] = await Promise.all([daySlots(date, c, min), prisma.patrolCheck.count({ where: { ok: false, fixedAt: null, cancelled: false } })]);
  const due = slots.filter((s) => s.status === "open" || s.status === "late");
  const next = slots.find((s) => s.status === "soon");
  return { due: due.length ? { time: [...new Set(due.map((s) => hhmm(s.slot)))].join(" dan "), areas: due.map((s) => AREAS[s.area]), late: due.some((s) => s.status === "late") } : null, next: next ? hhmm(next.slot) : null, findings };
}

const active = async (date: string) => {
  const rows = await prisma.attendance.findMany({ where: { bizDate: date, cancelled: false } });
  return (shift: Shift) => rows.some((a) => covers(a, shift));
};
const findingLine = (c: PatrolCheck) => ({ title: `${AREAS[c.area]}: ${checkText(c)}`, detail: `${c.staffName}, ${c.bizDate} ${hhmm(minOn(c.bizDate, c.at))}` });

/** Untuk dashboard. Jadwal hanya dianggap terlewat kalau shift itu ada orangnya. */
export async function roundsTodo(staff: Staff) {
  const now = new Date();
  const date = bizDate(now);
  const c = await getRounds();
  const [{ slots }, findings, on, rests] = await Promise.all([
    daySlots(date, c, minOn(date, now)), openFindings(), active(date), prisma.rest.findMany({ where: { endedAt: null, attendance: { bizDate: date, clockOut: null } } }),
  ]);
  return { findings: findings.map((x) => checkView(x, staff, true)), missed: slots.filter((s) => s.status === "missed" && on(s.shift)).map((s) => `${AREAS[s.area]} ${hhmm(s.slot)}`), resting: rests.map((r) => r.attendanceId) };
}

/** Untuk serah terima satu shift. */
export async function shiftRounds(date: string, shift: Shift) {
  const c = await getRounds();
  const [{ slots, checks, closed }, findings, refills, on] = await Promise.all([daySlots(date, c, minOn(date, new Date())), openFindings(), prisma.refill.findMany({ where: { bizDate: date, shift } }), active(date)]);
  const works = on(shift) && !closed;
  const board = refillBoard(c, refills, date);
  return {
    findings: findings.filter((x) => x.bizDate >= addDays(date, -30)).map(findingLine),
    missed: !works ? [] : [
      ...slots.filter((s) => s.shift === shift && s.status === "missed").map((s) => `${AREAS[s.area]} ${hhmm(s.slot)}`),
      ...ROUND_AREAS.flatMap((a) => {
        const n = checks.filter((x) => x.area === a && x.slot === null && x.shift === shift).length;
        return n < c.areas[a].perShift ? [`${AREAS[a]} oleh head (${n} dari ${c.areas[a].perShift})`] : [];
      }),
    ],
    refilled: board.flatMap((a) => { const l = a.items.filter((i) => i.filled).map((i) => i.name); return l.length ? [{ title: a.label, detail: l.join(", ") }] : []; }),
    unchecked: works ? board.filter((a) => !a.checked).map((a) => a.label) : [],
  };
}
