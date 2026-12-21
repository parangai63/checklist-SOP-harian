// Serah terima: catatan dari shift sebelumnya wajib dibaca sebelum mencentang tugas.
// Ringkasan tugas dan kas disusun dari data checklist saat dibaca, jadi tidak perlu diketik ulang.

import type { Attendance, Prisma, Staff } from "@prisma/client";
import prisma from "../prismaClient";
import { SHIFTS, addDays, hhmm, minOn, type Shift } from "../engine/rules";
import { HttpError, badRequest, conflict } from "../lib/httpError";
import { logActivity } from "../lib/activity";
import { text } from "../lib/validate";
import { covers, isHeadPost, requireDuty } from "./attendanceService";

export const NOTE_FIELDS = [
  { id: "head", label: "Catatan head", head: true },
  { id: "prepare", label: "Catatan prepare", head: true },
  { id: "stok", label: "Stok menipis atau habis" },
  { id: "alat", label: "Alat bermasalah" },
  { id: "pesan", label: "Pesan untuk shift berikutnya" },
  { id: "grinder", label: "Kondisi grinder" },
  { id: "mesin", label: "Kondisi mesin espresso" },
  { id: "beans", label: "Kondisi beans" },
  { id: "kualitas", label: "Masalah kualitas" },
  { id: "penyesuaian", label: "Yang masih perlu disesuaikan" },
];
type Notes = Record<string, string>;
export type ShiftRef = { bizDate: string; shift: Shift };

const before = (r: ShiftRef): ShiftRef => (r.shift === "sr" ? { bizDate: r.bizDate, shift: "pg" } : { bizDate: addDays(r.bizDate, -1), shift: "sr" });

/** Shift terakhir sebelum ini yang ada orangnya atau ada catatannya, sampai 7 hari ke belakang (melewati hari libur). */
export async function previousShift(now: ShiftRef): Promise<ShiftRef | null> {
  const since = addDays(now.bizDate, -7);
  const [rows, notes] = await Promise.all([
    prisma.attendance.findMany({ where: { bizDate: { gte: since, lte: now.bizDate }, cancelled: false } }),
    prisma.handover.findMany({ where: { bizDate: { gte: since, lte: now.bizDate } }, select: { bizDate: true, shift: true } }),
  ]);
  for (let r = before(now); r.bizDate >= since; r = before(r)) {
    if (notes.some((n) => n.bizDate === r.bizDate && n.shift === r.shift) || rows.some((a) => a.bizDate === r.bizDate && covers(a, r.shift))) return r;
  }
  return null;
}

/** Serah terima yang masih harus dibaca. Yang ikut bekerja di shift sebelumnya tidak perlu membaca catatannya sendiri. */
export async function unread(staffId: string, duty: Attendance, shift: Shift): Promise<ShiftRef | null> {
  if (!covers(duty, shift)) return null;
  const prev = await previousShift({ bizDate: duty.bizDate, shift });
  if (!prev) return null;
  const [read, own] = await Promise.all([
    prisma.handoverRead.findUnique({ where: { staffId_bizDate_shift: { staffId, ...prev } } }),
    prisma.attendance.findMany({ where: { staffId, bizDate: prev.bizDate, cancelled: false } }),
  ]);
  return read || own.some((a) => covers(a, prev.shift)) ? null : prev;
}

async function dutyFor(staff: Staff, shift: unknown) {
  if (shift !== "pg" && shift !== "sr") throw badRequest("Pilih shift.");
  const duty = await requireDuty(staff.id);
  if (!covers(duty, shift)) throw new HttpError(403, `Kamu tidak bertugas di shift ${SHIFTS[shift].toLowerCase()}.`);
  return { duty, shift: shift as Shift };
}

export async function markRead(staff: Staff, body: { shift?: unknown }) {
  const { duty, shift } = await dutyFor(staff, body.shift);
  const prev = await previousShift({ bizDate: duty.bizDate, shift });
  if (prev) await prisma.handoverRead.createMany({ data: { staffId: staff.id, ...prev, at: new Date() }, skipDuplicates: true });
}

export const refLabel = (r: ShiftRef) => ({ ...r, label: SHIFTS[r.shift] });

export async function readNotes(r: ShiftRef) {
  const h = await prisma.handover.findUnique({ where: { bizDate_shift: r } });
  const notes = (h?.notes ?? {}) as Notes;
  return {
    byName: h?.byName ?? null, at: h ? hhmm(minOn(r.bizDate, h.at)) : null, version: h?.version ?? 0,
    notes: NOTE_FIELDS.map((f) => ({ ...f, head: !!f.head, value: notes[f.id] ?? "" })),
  };
}

export async function saveNotes(staff: Staff, body: { shift?: unknown; notes?: unknown; version?: unknown }) {
  const { duty, shift } = await dutyFor(staff, body.shift);
  const head = isHeadPost(duty);
  const key = { bizDate: duty.bizDate, shift };
  const input = (body.notes ?? {}) as Record<string, unknown>;
  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(4200, 3)`;
    const old = await tx.handover.findUnique({ where: { bizDate_shift: key } });
    if ((old?.version ?? 0) !== body.version) throw conflict("Catatan ini baru saja diubah orang lain. Muat ulang supaya tulisannya tidak tertimpa.");
    const was = (old?.notes ?? {}) as Notes;
    const notes: Notes = {};
    for (const f of NOTE_FIELDS) {
      const v = f.head && !head ? (was[f.id] ?? "") : text(input[f.id], 600); // kolom head dipertahankan kalau yang menyimpan bukan head
      if (v) notes[f.id] = v;
    }
    const data = { notes: notes as Prisma.InputJsonObject, byName: staff.name, at: new Date() };
    if (old) await tx.handover.update({ where: { bizDate_shift: key }, data: { ...data, version: { increment: 1 } } });
    else await tx.handover.create({ data: { ...key, ...data } });
    const changes = Object.fromEntries(NOTE_FIELDS.filter((f) => (was[f.id] ?? "") !== (notes[f.id] ?? "")).map((f) => [f.label, [was[f.id] ?? "-", notes[f.id] ?? "-"] as [unknown, unknown]]));
    await logActivity(tx, staff, { action: "update", entity: "handovers", entityId: `${key.bizDate}|${shift}`, summary: `Menyimpan serah terima shift ${SHIFTS[shift].toLowerCase()} ${key.bizDate}`, changes });
  });
}
