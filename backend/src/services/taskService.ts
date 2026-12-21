// Daftar tugas yang dikelola admin. Menambah dan menghapus berlaku mulai tanggal tertentu; nama
// yang sudah dicentang tersalin di tabel ticks, jadi mengedit teks tidak mengubah riwayat.

import { randomUUID } from "crypto";
import prisma from "../prismaClient";
import { AREAS, STAGES, bizDate, isDate } from "../engine/rules";
import { badRequest, conflict, notFound } from "../lib/httpError";
import { type Actor, type Changes, logActivity } from "../lib/activity";
import { text } from "../lib/validate";

type Body = { stage?: unknown; area?: unknown; group?: unknown; title?: unknown; hint?: unknown; date?: unknown; version?: unknown };
const TASK_AREAS = ["bar", "gst", "km", "dpr", "hlm", "hd", "ksr", "pri"];

const clean = (b: Body) => ({ group: text(b.group, 80, "Kelompok"), title: text(b.title, 160, "Tugas"), hint: text(b.hint, 240) });
function effective(v: unknown) {
  if (!isDate(v) || v < bizDate(new Date())) throw badRequest("Tanggal berlaku minimal hari ini.");
  return v;
}

/** Semua tugas yang masih berlaku atau dijadwalkan. */
export function listTasks() {
  return prisma.task.findMany({ where: { OR: [{ toDate: null }, { toDate: { gt: bizDate(new Date()) } }] }, orderBy: [{ order: "asc" }, { id: "asc" }] });
}

export async function createTask(b: Body, actor: Actor) {
  if (typeof b.stage !== "string" || !Object.hasOwn(STAGES, b.stage) || typeof b.area !== "string" || !TASK_AREAS.includes(b.area)) throw badRequest("Pilih area dan tahap.");
  const data = clean(b);
  const fromDate = effective(b.date);
  const last = await prisma.task.aggregate({ _max: { order: true } });
  const id = `b-${randomUUID()}`;
  const [t] = await prisma.$transaction([
    prisma.task.create({ data: { id, stage: b.stage, area: b.area, ...data, fromDate, order: (last._max.order ?? 0) + 10 } }),
    logActivity(prisma, actor, { action: "create", entity: "tasks", entityId: id, summary: `Menambah tugas "${data.title}" di ${AREAS[b.area]}, mulai ${fromDate}` }),
  ]);
  return t;
}

async function change(id: string, version: unknown, data: object, summary: string, actor: Actor, changes?: Changes) {
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.task.updateMany({ where: { id, version: typeof version === "number" ? version : -1 }, data: { ...data, version: { increment: 1 } } });
    if (!count) throw conflict("Tugas ini baru saja diubah orang lain. Muat ulang lalu coba lagi.");
    await logActivity(tx, actor, { action: "update", entity: "tasks", entityId: id, summary, changes });
  });
}
async function find(id: string) {
  const t = await prisma.task.findUnique({ where: { id } });
  if (!t) throw notFound("Tugas tidak ditemukan.");
  return t;
}

export async function updateTask(id: string, b: Body, actor: Actor) {
  const t = await find(id);
  const data = clean(b);
  const changes: Changes = {};
  for (const [k, label] of [["group", "Kelompok"], ["title", "Tugas"], ["hint", "Petunjuk"]] as const) if (t[k] !== data[k]) changes[label] = [t[k], data[k]];
  if (Object.keys(changes).length) await change(id, b.version, data, `Mengubah tugas "${t.title}"`, actor, changes);
}

/** date kosong = batalkan jadwal hapus. */
export async function endTask(id: string, b: Body, actor: Actor) {
  const t = await find(id);
  const toDate = b.date === null ? null : effective(b.date);
  await change(id, b.version, { toDate }, toDate ? `Menghapus tugas "${t.title}" mulai ${toDate}` : `Membatalkan penghapusan tugas "${t.title}"`, actor);
}
