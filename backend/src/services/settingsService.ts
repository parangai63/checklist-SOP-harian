// Pengaturan admin: jam tahap, modal kasir, dan hari libur.

import type { Prisma } from "@prisma/client";
import prisma from "../prismaClient";
import { DEFAULT_FLOAT } from "../engine/cash";
import { DEFAULT_TIMES, TIME_KEYS, bizDate, hhmm, isDate, lockOf, parseBizTime, shiftOfTime, type Times } from "../engine/rules";
import { badRequest } from "../lib/httpError";
import { type Actor, type Changes, logActivity } from "../lib/activity";
import { text } from "../lib/validate";

const KEY = "rules";
type Rules = { times: Times; float: number; calibrateBy: number };
const DEFAULT_CALIBRATE_BY = 8 * 60;

export async function getRules(): Promise<Rules> {
  const v = (await prisma.setting.findUnique({ where: { key: KEY } }))?.value as Partial<Rules> | undefined;
  return { times: { ...DEFAULT_TIMES, ...v?.times }, float: v?.float ?? DEFAULT_FLOAT, calibrateBy: v?.calibrateBy ?? DEFAULT_CALIBRATE_BY };
}

export async function setRules(body: { times?: unknown; float?: unknown; calibrateBy?: unknown }, actor: Actor) {
  const before = await getRules();
  const input = (body.times ?? {}) as Record<string, { start?: unknown; due?: unknown } | undefined>;
  const times = { ...before.times };
  const changes: Changes = {};
  for (const k of TIME_KEYS) {
    const v = input[k];
    if (!v) continue;
    const start = parseBizTime(v.start);
    const due = parseBizTime(v.due);
    if (start === null || due === null) throw badRequest("Semua jam harus berformat JJ:MM.");
    if (due <= start) throw badRequest("Batas kirim harus setelah jam dibuka.");
    const lock = lockOf(shiftOfTime(k));
    if (due > lock) throw badRequest(`Batas kirim ${shiftOfTime(k) === "pg" ? "shift pagi" : "shift sore"} paling akhir jam ${hhmm(lock)}, saat shift ditutup.`);
    const show = (w: { start: number; due: number }) => `${hhmm(w.start)} sampai ${hhmm(w.due)}`;
    if (show(times[k]) !== show({ start, due })) changes[k] = [show(times[k]), show({ start, due })];
    times[k] = { start, due };
  }
  const float = body.float ?? before.float;
  if (!Number.isInteger(float) || (float as number) < 0 || (float as number) > 100_000_000) throw badRequest("Modal kasir harus angka bulat.");
  if (float !== before.float) changes["Modal kasir"] = [before.float, float];
  const calibrateBy = body.calibrateBy === undefined ? before.calibrateBy : parseBizTime(body.calibrateBy);
  if (calibrateBy === null || calibrateBy >= lockOf("pg")) throw badRequest(`Batas kalibrasi harus sebelum jam ${hhmm(lockOf("pg"))}.`);
  if (calibrateBy !== before.calibrateBy) changes["Batas kalibrasi"] = [hhmm(before.calibrateBy), hhmm(calibrateBy)];
  if (!Object.keys(changes).length) return;
  const value = { times, float, calibrateBy } as Prisma.InputJsonObject;
  await prisma.$transaction([
    prisma.setting.upsert({ where: { key: KEY }, create: { key: KEY, value }, update: { value } }),
    logActivity(prisma, actor, { action: "update", entity: "settings", summary: "Mengubah jam tahap, batas kalibrasi, atau modal kasir", changes }),
  ]);
}

export const getDayNote = (date: string) => prisma.dayNote.findUnique({ where: { date } });
export const listDayNotes = () => prisma.dayNote.findMany({ where: { date: { gte: bizDate(new Date()) } }, orderBy: { date: "asc" } });

export async function setDayNote(date: string, body: { closed?: unknown; note?: unknown }, actor: Actor) {
  if (!isDate(date) || date < bizDate(new Date())) throw badRequest("Tanggal minimal hari ini.");
  const closed = body.closed === true;
  const note = text(body.note, 300);
  await prisma.$transaction([
    closed || note
      ? prisma.dayNote.upsert({ where: { date }, create: { date, closed, note }, update: { closed, note } })
      : prisma.dayNote.deleteMany({ where: { date } }),
    logActivity(prisma, actor, {
      action: "update", entity: "day_notes", entityId: date,
      summary: closed ? `Menandai ${date} libur${note ? `: ${note}` : ""}` : note ? `Catatan ${date}: ${note}` : `Menghapus catatan ${date}`,
    }),
  ]);
}
