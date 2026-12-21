// Kalibrasi espresso dan filter: satu catatan per beans per shift, dicicip rekan lain.

import type { Calibration, CoffeeLine, Prisma, Staff } from "@prisma/client";
import prisma from "../prismaClient";
import { SHIFTS, bizDate, hhmm, isDate, minOn, shiftsOf, type Shift } from "../engine/rules";
import { EMPTY, REASONS, STATUS, TASTES, calState, ratio, readRecipe, recipeDiff, recipeMissing, recipeText, type Confirm, type LineType, type Pour, type Recipe } from "../engine/coffee";
import { dayDiff } from "../engine/maintenance";
import { beanGrams } from "../engine/report";
import { shiftOfMinute } from "../engine/rounds";
import { HttpError, badRequest, conflict, notFound } from "../lib/httpError";
import { type Changes, logActivity } from "../lib/activity";
import { text } from "../lib/validate";
import { asPeriod, covers, dutyOf, isHeadPost, isReviewer, requireDuty, requireReviewer } from "./attendanceService";
import { getRules } from "./settingsService";

type Body = Record<string, unknown>;
type Db = Prisma.TransactionClient;
type History = { by: string; at: string; status: string; reason: string };

const LATEST: Prisma.CalibrationOrderByWithRelationInput[] = [{ bizDate: "desc" }, { shift: "desc" }]; // "sr" sesudah "pg"
const typeOf = (l: CoffeeLine) => l.type as LineType;
const recipeOf = (v: Prisma.JsonValue): Recipe => ({ ...EMPTY, ...(v as Partial<Recipe>) });
const confirmsOf = (c: Calibration) => c.confirms as unknown as Confirm[];
const stateOf = (c: Calibration | null) => calState(c && { mode: c.mode, confirms: confirmsOf(c), skippedBy: c.skippedBy });
const json = (v: unknown) => v as Prisma.InputJsonValue;

/** Catatan terakhir sebelum shift ini. */
const before = (db: Db, lineId: string, date: string, shift: string) =>
  db.calibration.findFirst({ where: { lineId, mode: { not: "none" }, OR: [{ bizDate: { lt: date } }, ...(shift === "sr" ? [{ bizDate: date, shift: "pg" }] : [])] }, orderBy: LATEST });
const activeLines = () => prisma.coffeeLine.findMany({ where: { active: true }, orderBy: [{ type: "asc" }, { regular: "desc" }, { order: "asc" }, { name: "asc" }] });

function view(line: CoffeeLine, c: Calibration) {
  const r = recipeOf(c.recipe);
  return {
    version: c.version, mode: c.mode, status: c.status, statusLabel: STATUS[c.status as keyof typeof STATUS] ?? "", recipe: r, pours: c.pours as unknown as Pour[], text: recipeText(typeOf(line), r), ratio: ratio(typeOf(line), r),
    taste: c.taste as Record<string, string>, profile: c.profile, note: c.note, by: c.staffName, byId: c.staffId, helper: c.helper, when: `${SHIFTS[c.shift as Shift]} ${c.bizDate}`, bizDate: c.bizDate, at: hhmm(minOn(c.bizDate, c.at)),
    roastDate: c.roastDate, confirms: confirmsOf(c), skippedBy: c.skippedBy, recals: c.recals, reason: REASONS[c.reason] ?? c.reason,
  };
}

/** Standar filter dipakai kalau belum pernah ada catatan. */
const standardOf = (l: CoffeeLine) => (recipeMissing(typeOf(l), recipeOf(l.standard)).length ? null : recipeOf(l.standard));

const shiftNow = (duty: Parameters<typeof asPeriod>[0] | null, now: Date, min: number): Shift => (duty ? (shiftsOf(asPeriod(duty), now).at(-1) ?? shiftOfMinute(min)) : shiftOfMinute(min));
const needed = (l: CoffeeLine, shift: string) => l.type === "esp" && l.regular && shift === "pg";

export async function coffeePage(staff: Staff) {
  const now = new Date();
  const date = bizDate(now);
  const min = minOn(date, now);
  const [duty, reviewer, lines, { calibrateBy }, waste] = await Promise.all([
    dutyOf(staff.id), isReviewer(staff), activeLines(), getRules(), prisma.report.findMany({ where: { bizDate: date, type: "ws", kind: { in: ["ke", "kf"] }, cancelled: false } }),
  ]);
  const shift = shiftNow(duty, now, min);
  const entries = await prisma.calibration.findMany({ where: { bizDate: date, shift } });
  const people = await prisma.attendance.findMany({ where: { bizDate: date, clockOut: null, cancelled: false, NOT: { staffId: staff.id } }, include: { staff: { select: { name: true } } } });
  return {
    bizDate: date, shift, shiftLabel: SHIFTS[shift], onDuty: !!duty, reviewer, due: hhmm(calibrateBy), overdue: shift === "pg" && min > calibrateBy,
    tastes: TASTES, reasons: REASONS, people: people.map((p) => p.staff.name),
    lines: await Promise.all(lines.map(async (l) => {
      const c = entries.find((e) => e.lineId === l.id) ?? null;
      const prev = await before(prisma, l.id, date, shift);
      const state = stateOf(c);
      const mine = c?.staffId === staff.id;
      const standard = standardOf(l);
      return {
        id: l.id, name: l.name, type: typeOf(l), regular: l.regular, note: l.note, required: needed(l, shift), state, diff: c?.mode === "new" && prev ? recipeDiff(recipeOf(c.recipe), recipeOf(prev.recipe)) : [], entry: c && view(l, c), previous: prev && view(l, prev), standard: standard && { recipe: standard, text: recipeText(typeOf(l), standard) },
        roastDays: c?.roastDate || prev?.roastDate ? dayDiff((c?.roastDate || prev?.roastDate)!, date) : null,
        canSame: !c && (prev ? prev.status !== "r" : !!standard), canTaste: !!duty && !!c && c.mode === "new" && !mine, canSkip: !!duty && state === "waiting" && (mine || isHeadPost(duty)),
        recal: !!c && c.mode !== "none" && !(mine && !confirmsOf(c).length),
      };
    })),
    beans: { shots: waste.filter((w) => w.kind === "ke").reduce((n, w) => n + w.qty, 0), brews: waste.filter((w) => w.kind === "kf").length, grams: Math.round(waste.reduce((n, w) => n + beanGrams(w.kind, w.qty), 0)) },
  };
}

async function context(staff: Staff, lineId: string) {
  const duty = await requireDuty(staff.id);
  const line = await prisma.coffeeLine.findUnique({ where: { id: lineId } });
  if (!line || !line.active) throw notFound("Beans ini tidak ada di daftar kalibrasi.");
  const now = new Date();
  const key = { bizDate: duty.bizDate, shift: shiftNow(duty, now, minOn(duty.bizDate, now)), lineId };
  return { duty, line, now, key };
}
const lock = (tx: Db) => tx.$executeRaw`SELECT pg_advisory_xact_lock(4200, 8)`;

function readPours(v: unknown): Pour[] {
  if (!Array.isArray(v)) return [];
  return v.slice(0, 10).map((x) => {
    const p = (x ?? {}) as Body;
    const ml = p.ml ?? 0;
    if (typeof ml !== "number" || !Number.isFinite(ml) || ml < 0 || ml > 2000) throw badRequest("Air per tuang harus angka 0 sampai 2000.");
    return { name: text(p.name, 24, "Nama tahap tuang"), ml, at: text(p.at, 8) };
  });
}

/** Isi baru, pakai resep terakhir, tandai tidak dipakai, atau kalibrasi ulang (wajib alasan). */
export async function saveCalibration(staff: Staff, lineId: string, b: Body) {
  const { line, now, key } = await context(staff, lineId);
  const type = typeOf(line);
  const { mode } = b;
  if (mode !== "new" && mode !== "same" && mode !== "none") throw badRequest("Pilih cara mengisi.");
  await prisma.$transaction(async (tx) => {
    await lock(tx);
    const old = await tx.calibration.findUnique({ where: { bizDate_shift_lineId: key } });
    if ((old?.version ?? 0) !== b.version) throw conflict("Kalibrasi beans ini baru saja diisi orang lain. Muat ulang lalu cek lagi.");
    const base = { staffId: staff.id, staffName: staff.name, at: now, mode, confirms: [], skippedBy: null };
    let data: Omit<Prisma.CalibrationUncheckedCreateInput, "bizDate" | "shift" | "lineId">;
    if (mode !== "new") {
      if (old) throw badRequest("Beans ini sudah diisi. Pakai kalibrasi ulang.");
      const prev = await before(tx, lineId, key.bizDate, key.shift);
      const standard = standardOf(line);
      if (mode === "none" && type !== "esp") throw badRequest("Filter tidak perlu ditandai tidak dipakai.");
      if (mode === "same" && !prev && !standard) throw badRequest("Belum ada resep sebelumnya.");
      if (mode === "same" && prev?.status === "r") throw badRequest("Catatan terakhir RE-CALIBRATE, jadi harus dikalibrasi ulang.");
      data = mode === "none" ? { ...base, status: "", recipe: {}, pours: [], taste: {} }
        : { ...base, status: prev?.status ?? "p", recipe: json(prev ? prev.recipe : standard), pours: json(prev?.pours ?? []), taste: {}, roastDate: prev?.roastDate ?? null };
    } else {
      const recipe = readRecipe(b.recipe);
      if (!recipe) throw badRequest("Ada angka yang tidak masuk akal. Periksa lagi isiannya.");
      const pours = type === "fil" ? readPours(b.pours) : [];
      const poured = pours.reduce((n, p) => n + p.ml, 0);
      if (poured) recipe.water = Math.round(poured * 10) / 10;
      const missing = recipeMissing(type, recipe);
      if (missing.length) throw badRequest(`Belum diisi: ${missing.join(", ")}.`);
      if (typeof b.status !== "string" || !Object.hasOwn(STATUS, b.status)) throw badRequest("Pilih status PASS, MONITOR, atau RE-CALIBRATE.");
      const roastDate = b.roastDate ? b.roastDate : null;
      if (roastDate !== null && (!isDate(roastDate) || roastDate > key.bizDate)) throw badRequest("Tanggal sangrai tidak boleh di masa depan.");
      const taste = Object.fromEntries(Object.entries((b.taste ?? {}) as Body).filter(([k, v]) => Object.hasOwn(TASTES, k) && (v === "k" || v === "p" || v === "b")));
      const recal = !!old && old.mode !== "none" && !(old.staffId === staff.id && !confirmsOf(old).length);
      let reason = old?.reason ?? "";
      if (recal) {
        if (typeof b.reason !== "string" || !Object.hasOwn(REASONS, b.reason)) throw badRequest("Pilih alasan kalibrasi ulang.");
        reason = b.reason === "lain" ? text(b.reasonNote, 80, "Alasan kalibrasi ulang") : b.reason;
      }
      const history = (old?.history ?? []) as unknown as History[];
      data = {
        ...base, status: b.status, recipe: json(recipe), pours: json(pours), taste: json(taste), roastDate, profile: text(b.profile, 200), note: text(b.note, 300), helper: text(b.helper, 60), reason,
        recals: (old?.recals ?? 0) + (recal ? 1 : 0), history: json(recal ? [...history, { by: old.staffName, at: hhmm(minOn(old.bizDate, old.at)), status: old.status, reason }].slice(-10) : history),
      };
    }
    if (old) await tx.calibration.update({ where: { id: old.id }, data: { ...data, version: { increment: 1 } } });
    else await tx.calibration.create({ data: { ...key, ...data } });
  });
}

async function withEntry(staff: Staff, lineId: string, fn: (tx: Db, c: Calibration, head: boolean, at: string) => Promise<Prisma.CalibrationUpdateInput>) {
  const { duty, key, now } = await context(staff, lineId);
  await prisma.$transaction(async (tx) => {
    await lock(tx);
    const c = await tx.calibration.findUnique({ where: { bizDate_shift_lineId: key } });
    if (!c || c.mode !== "new") throw badRequest("Belum ada kalibrasi yang perlu dicicip.");
    await tx.calibration.update({ where: { id: c.id }, data: { ...(await fn(tx, c, isHeadPost(duty), hhmm(minOn(key.bizDate, now)))), version: { increment: 1 } } });
  });
}

/** Rekan lain mencicip. Pendapatnya bisa diganti, misalnya setelah resep disesuaikan. */
export const confirmCalibration = (staff: Staff, lineId: string, b: Body) =>
  withEntry(staff, lineId, async (_tx, c, _head, at) => {
    if (typeof b.ok !== "boolean") throw badRequest("Pilih rasa pas atau ada catatan.");
    if (c.staffId === staff.id) throw new HttpError(403, "Kalibrasimu sendiri harus dicicip orang lain.");
    if (b.version !== c.version) throw conflict("Kalibrasi ini baru saja berubah. Muat ulang lalu cicip lagi.");
    const mine: Confirm = { staffId: staff.id, name: staff.name, ok: b.ok, note: text(b.note, 200, b.ok ? undefined : "Catatan rasa"), at };
    return { confirms: json([...confirmsOf(c).filter((x) => x.staffId !== staff.id), mine]) };
  });

export const skipTasting = (staff: Staff, lineId: string) =>
  withEntry(staff, lineId, async (_tx, c, head) => {
    if (c.staffId !== staff.id && !head) throw new HttpError(403, "Hanya kalibratornya atau head yang bisa melewati.");
    if (confirmsOf(c).length) throw conflict("Kalibrasi ini sudah dicicip rekan lain.");
    return { skippedBy: staff.name };
  });

export async function lineHistory(id: string) {
  const line = await prisma.coffeeLine.findUnique({ where: { id } });
  if (!line) throw notFound("Beans ini tidak ditemukan.");
  const rows = await prisma.calibration.findMany({ where: { lineId: id, mode: { not: "none" } }, orderBy: LATEST, take: 40 });
  return { name: line.name, rows: rows.map((c) => ({ id: c.id, ...view(line, c) })) };
}

// ---------- daftar beans, diatur head dan admin ----------

export async function listLines(staff: Staff) {
  await requireReviewer(staff);
  return (await prisma.coffeeLine.findMany({ orderBy: [{ active: "desc" }, { type: "asc" }, { order: "asc" }, { name: "asc" }] })).map((l) => ({ ...l, standard: recipeOf(l.standard) }));
}

async function readLine(b: Body, type: string, id?: string) {
  const name = text(b.name, 40, "Nama beans");
  if (await prisma.coffeeLine.count({ where: { name: { equals: name, mode: "insensitive" }, ...(id ? { NOT: { id } } : {}) } })) throw conflict("Nama ini sudah ada, mungkin sedang nonaktif.");
  const standard = readRecipe(b.standard);
  if (!standard) throw badRequest("Ada angka resep standar yang tidak masuk akal.");
  return { name, regular: type === "esp" && b.regular === true, active: b.active !== false, note: text(b.note, 300), standard: json(type === "fil" ? standard : {}) };
}

export async function createLine(staff: Staff, b: Body) {
  await requireReviewer(staff);
  const data = await readLine(b, "esp");
  const l = await prisma.coffeeLine.create({ data: { ...data, type: "esp", order: 100 } });
  await logActivity(prisma, staff, { action: "create", entity: "coffee_lines", entityId: l.id, summary: `Menambah beans kalibrasi ${l.name}` });
}

export async function updateLine(staff: Staff, id: string, b: Body) {
  await requireReviewer(staff);
  const old = await prisma.coffeeLine.findUnique({ where: { id } });
  if (!old) throw notFound("Beans ini tidak ditemukan.");
  const data = await readLine(b, old.type, id);
  const { count } = await prisma.coffeeLine.updateMany({ where: { id, version: typeof b.version === "number" ? b.version : -1 }, data: { ...data, version: { increment: 1 } } });
  if (!count) throw conflict("Beans ini baru saja diubah orang lain. Muat ulang lalu coba lagi.");
  const changes: Changes = {};
  if (old.name !== data.name) changes.Nama = [old.name, data.name];
  if (old.regular !== data.regular) changes["Kalibrasi harian"] = [old.regular, data.regular];
  if (old.active !== data.active) changes.Aktif = [old.active, data.active];
  if (old.type === "fil") changes["Resep standar"] = [recipeText("fil", recipeOf(old.standard)), recipeText("fil", recipeOf(data.standard as Prisma.JsonValue))];
  await logActivity(prisma, staff, { action: "update", entity: "coffee_lines", entityId: id, summary: `Mengubah beans kalibrasi ${data.name}`, changes });
}

// ---------- untuk halaman lain ----------

/** Espresso harian yang belum dikalibrasi pagi, setelah batas jam dan kalau shift paginya ada orang. */
async function missingOf(date: string, lines: CoffeeLine[], entries: Calibration[]) {
  const now = new Date();
  const { calibrateBy } = await getRules();
  if (minOn(date, now) <= calibrateBy) return [];
  const works = (await prisma.attendance.findMany({ where: { bizDate: date, cancelled: false } })).some((a) => covers(a, "pg"));
  return works ? lines.filter((l) => needed(l, "pg") && !entries.some((e) => e.lineId === l.id && e.shift === "pg")).map((l) => l.name) : [];
}

/** Ringkas untuk dashboard dan halaman Tugas. */
export async function coffeeTodo() {
  const date = bizDate(new Date());
  const [lines, entries] = await Promise.all([activeLines(), prisma.calibration.findMany({ where: { bizDate: date } })]);
  const named = (s: string) => entries.filter((e) => stateOf(e) === s).flatMap((e) => lines.find((l) => l.id === e.lineId)?.name ?? []);
  return { missing: await missingOf(date, lines, entries), waiting: named("waiting"), noted: named("noted") };
}

/** Untuk serah terima: resep yang berlaku di akhir shift ini dan apa yang berubah. */
export async function shiftCoffee(date: string, shift: Shift) {
  const [lines, entries] = await Promise.all([activeLines(), prisma.calibration.findMany({ where: { bizDate: date } })]);
  const rows = await Promise.all(lines.map(async (l) => {
    const c = entries.find((e) => e.lineId === l.id && e.shift === shift && e.mode !== "none") ?? null;
    const prev = await before(prisma, l.id, date, shift);
    const now = c ?? prev;
    if (!now) return [];
    const diff = c?.mode === "new" && prev ? recipeDiff(recipeOf(c.recipe), recipeOf(prev.recipe)) : [];
    return [{
      title: `${l.name}: ${recipeText(typeOf(l), recipeOf(now.recipe))}`,
      detail: [STATUS[now.status as keyof typeof STATUS], `${now.staffName}, ${SHIFTS[now.shift as Shift].toLowerCase()} ${now.bizDate}`, ...diff, ...confirmsOf(now).filter((x) => !x.ok).map((x) => `${x.name}: ${x.note}`), now.note].filter(Boolean).join(". "),
    }];
  }));
  return {
    recipes: rows.flat(), missing: shift === "pg" ? await missingOf(date, lines, entries) : [],
    waiting: entries.filter((e) => e.shift === shift && stateOf(e) === "waiting").flatMap((e) => lines.find((l) => l.id === e.lineId)?.name ?? []),
  };
}
