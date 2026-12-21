// Event, meeting, reservasi, task, dan pengumuman, beserta siapa yang sudah membacanya.
// Staf boleh mencatat reservasi. Jenis lain dibuat head dan admin.

import type { Event, EventRead, Prisma, Staff } from "@prisma/client";
import prisma from "../prismaClient";
import { EVENT_KINDS, cleanPhone, isHighlighted, isOpenEvent, type EventKind } from "../engine/event";
import { SHIFTS, addDays, bizDate, hhmm, isDate, parseBizTime, type Shift } from "../engine/rules";
import { HttpError, badRequest, conflict, notFound } from "../lib/httpError";
import { type Changes, logActivity } from "../lib/activity";
import { text } from "../lib/validate";
import { isReviewer, requireDuty } from "./attendanceService";

type Body = Record<string, unknown>;
type Full = Event & { reads: EventRead[] };
const ORDER: Prisma.EventOrderByWithRelationInput[] = [{ date: "asc" }, { start: { sort: "asc", nulls: "last" } }, { createdAt: "asc" }];

const readers = () => prisma.staff.findMany({ where: { active: true, NOT: { level: "admin" } }, select: { id: true, name: true }, orderBy: { name: "asc" } });

/** Reservasi yang dicatat staf ini sendiri dan belum lewat. */
const ownBooking = (e: Event, staff: Staff, today: string) => e.kind === "rs" && e.staffId === staff.id && e.date >= today;

function view(e: Full, staff: Staff, reviewer: boolean, people: { id: string; name: string }[], today: string) {
  const canEdit = reviewer || ownBooking(e, staff, today);
  return {
    id: e.id, kind: e.kind, label: EVENT_KINDS[e.kind as EventKind], title: e.title, date: e.date, start: e.start, end: e.end, shift: e.shift, shiftLabel: e.shift ? SHIFTS[e.shift as Shift] : "",
    time: e.start === null ? "" : hhmm(e.start) + (e.end === null ? "" : ` sampai ${hhmm(e.end)}`), important: e.important, note: e.note,
    // Nomor tamu hanya dibutuhkan sampai hari kedatangannya.
    guest: e.guest, guests: e.guests, phone: reviewer || e.date >= today ? e.phone : "", place: e.place, assigneeId: e.assigneeId, assigneeName: e.assigneeName,
    overdue: e.kind === "tk" && !e.doneAt && e.date < today, doneBy: e.doneBy, doneAt: e.doneAt ? bizDate(e.doneAt) : null, by: e.staffName, version: e.version,
    read: staff.level === "admin" || e.reads.some((r) => r.staffId === staff.id), readCount: people.filter((p) => e.reads.some((r) => r.staffId === p.id)).length, readers: people.length,
    unreadBy: reviewer ? people.filter((p) => !e.reads.some((r) => r.staffId === p.id)).map((p) => p.name) : [],
    canEdit, canFinish: e.kind === "tk" && (reviewer || !e.assigneeId || e.assigneeId === staff.id),
  };
}

export async function eventPage(staff: Staff) {
  const today = bizDate(new Date());
  const [reviewer, people, rows] = await Promise.all([
    isReviewer(staff), readers(),
    prisma.event.findMany({ where: { cancelled: false, OR: [{ date: { gte: addDays(today, -90) } }, { kind: "tk", doneAt: null }] }, include: { reads: true }, orderBy: ORDER }),
  ]);
  const show = (e: Full) => view(e, staff, reviewer, people, today);
  return {
    today, reviewer, people: people.map((p) => ({ id: p.id, name: p.name })),
    open: rows.filter((e) => isOpenEvent(e, today)).map(show), past: rows.filter((e) => !isOpenEvent(e, today)).reverse().slice(0, 60).map(show),
  };
}

/** Yang disorot di halaman Tugas dan Dashboard. Staf hanya melihat yang untuk shift-nya. */
export async function eventsNow(staff: Staff, reviewer: boolean, shifts: Shift[]) {
  const today = bizDate(new Date());
  const [people, rows] = await Promise.all([
    readers(),
    prisma.event.findMany({ where: { cancelled: false, OR: [{ date: { gte: addDays(today, -2), lte: addDays(today, 3) } }, { kind: "tk", doneAt: null, date: { lte: today } }] }, include: { reads: true }, orderBy: ORDER }),
  ]);
  return rows.filter((e) => isHighlighted(e, today) && (reviewer || !e.shift || !shifts.length || shifts.includes(e.shift as Shift))).map((e) => view(e, staff, reviewer, people, today));
}

async function read(b: Body) {
  const { kind } = b;
  if (typeof kind !== "string" || !Object.hasOwn(EVENT_KINDS, kind)) throw badRequest("Pilih jenisnya.");
  if (!isDate(b.date)) throw badRequest(kind === "tk" ? "Isi batas waktunya." : "Isi tanggalnya.");
  if (b.shift && b.shift !== "pg" && b.shift !== "sr") throw badRequest("Pilih untuk shift mana.");
  const clock = (v: unknown) => {
    if (!v) return null;
    const m = parseBizTime(v);
    if (m === null) throw badRequest("Jam harus berformat JJ:MM.");
    return m;
  };
  const start = kind === "an" ? null : clock(b.start);
  const end = kind === "an" || kind === "tk" ? null : clock(b.end);
  if (end !== null && (start === null || end <= start)) throw badRequest("Jam selesai harus setelah jam mulai.");
  const base = { kind, date: b.date, start, end, shift: (b.shift as string) || "", important: b.important === true, note: text(b.note, 500), guest: "", guests: 0, phone: "", place: text(b.place, 60), assigneeId: null as string | null, assigneeName: null as string | null };
  if (kind === "rs") {
    const guest = text(b.guest, 60, "Nama pemesan");
    if (!Number.isInteger(b.guests) || (b.guests as number) < 1 || (b.guests as number) > 500) throw badRequest("Isi jumlah orang, 1 sampai 500.");
    const phone = b.phone ? cleanPhone(b.phone) : "";
    if (b.phone && !phone) throw badRequest("Nomor HP belum benar. Contoh: 081234567890.");
    return { ...base, title: text(b.title, 80) || `Reservasi ${guest}`, guest, guests: b.guests as number, phone };
  }
  const title = text(b.title, 80, "Judul");
  if (kind !== "tk" || !b.assigneeId) return { ...base, title };
  const who = typeof b.assigneeId === "string" ? await prisma.staff.findUnique({ where: { id: b.assigneeId } }) : null;
  if (!who?.active || who.level === "admin") throw badRequest("Penanggung jawab ini tidak ditemukan.");
  return { ...base, title, assigneeId: who.id, assigneeName: who.name };
}

export async function createEvent(staff: Staff, b: Body) {
  const reviewer = await isReviewer(staff);
  if (!reviewer) {
    if (b.kind !== "rs") throw new HttpError(403, "Event, meeting, task, dan pengumuman dibuat head atau admin.");
    await requireDuty(staff.id);
  }
  const data = await read(b);
  if (data.date < bizDate(new Date())) throw badRequest("Tanggalnya sudah lewat.");
  const now = new Date();
  await prisma.$transaction(async (tx) => {
    const e = await tx.event.create({ data: { ...data, staffId: staff.id, staffName: staff.name, createdAt: now, reads: { create: { staffId: staff.id, at: now } } } });
    await logActivity(tx, staff, { action: "create", entity: "events", entityId: e.id, summary: `Menambah ${EVENT_KINDS[data.kind as EventKind].toLowerCase()} ${data.title} (${data.date})` });
  });
}

async function find(id: string) {
  const e = await prisma.event.findUnique({ where: { id } });
  if (!e || e.cancelled) throw notFound("Catatan ini tidak ditemukan. Mungkin sudah dihapus.");
  return e;
}
const LABELS = { title: "Judul", date: "Tanggal", start: "Jam mulai", end: "Jam selesai", shift: "Untuk shift", note: "Catatan", guest: "Atas nama", guests: "Jumlah orang", place: "Tempat", assigneeName: "Penanggung jawab", important: "Penting" } as const;

export async function updateEvent(staff: Staff, id: string, b: Body) {
  const old = await find(id);
  if (!(await isReviewer(staff)) && !ownBooking(old, staff, bizDate(new Date()))) throw new HttpError(403, "Hanya pembuatnya, head, atau admin yang bisa mengubah.");
  const remove = b.remove === true;
  const data = remove ? { cancelled: true } : await read({ ...b, kind: old.kind });
  const changes: Changes = {};
  if (!remove) for (const k of Object.keys(LABELS) as (keyof typeof LABELS)[]) if (old[k] !== (data as Event)[k]) changes[LABELS[k]] = [old[k], (data as Event)[k]];
  const now = new Date();
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.event.updateMany({ where: { id, cancelled: false, version: typeof b.version === "number" ? b.version : -1 }, data: { ...data, version: { increment: 1 } } });
    if (!count) throw conflict("Catatan ini baru saja diubah orang lain. Muat ulang lalu coba lagi.");
    // Isinya berubah, jadi semua orang perlu membaca ulang.
    if (Object.keys(changes).length) {
      await tx.eventRead.deleteMany({ where: { eventId: id, NOT: { staffId: staff.id } } });
      await tx.eventRead.createMany({ data: { eventId: id, staffId: staff.id, at: now }, skipDuplicates: true });
    }
    await logActivity(tx, staff, { action: remove ? "delete" : "update", entity: "events", entityId: id, summary: `${remove ? "Menghapus" : "Mengubah"} ${EVENT_KINDS[old.kind as EventKind].toLowerCase()} ${old.title} (${old.date})`, changes });
  });
}

export async function readEvents(staff: Staff, b: Body) {
  if (staff.level === "admin") return;
  const ids = Array.isArray(b.ids) ? b.ids.filter((x): x is string => typeof x === "string").slice(0, 50) : [];
  const rows = await prisma.event.findMany({ where: { id: { in: ids }, cancelled: false }, select: { id: true } });
  await prisma.eventRead.createMany({ data: rows.map((e) => ({ eventId: e.id, staffId: staff.id, at: new Date() })), skipDuplicates: true });
}

/** Task selesai, atau dibuka lagi kalau salah tekan. */
export async function finishEvent(staff: Staff, id: string, b: Body) {
  const e = await find(id);
  if (e.kind !== "tk") throw badRequest("Hanya task yang bisa ditandai selesai.");
  if (!(await isReviewer(staff))) {
    if (e.assigneeId && e.assigneeId !== staff.id) throw new HttpError(403, `Task ini dipegang ${e.assigneeName}.`);
    await requireDuty(staff.id);
  }
  const done = b.done !== false;
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.event.updateMany({ where: { id, cancelled: false, doneAt: done ? null : { not: null } }, data: done ? { doneAt: new Date(), doneBy: staff.name } : { doneAt: null, doneBy: null } });
    if (!count) throw conflict(done ? "Task ini sudah ditandai selesai." : "Task ini masih terbuka.");
    await logActivity(tx, staff, { action: "update", entity: "events", entityId: id, summary: `${done ? "Menyelesaikan" : "Membuka lagi"} task ${e.title}` });
  });
}
