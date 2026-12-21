// Maintenance dan langganan dengan jadwal berulang. Langganan dan biaya hanya untuk head dan admin.

import { randomUUID } from "crypto";
import { Prisma, type Maintenance, type Staff } from "@prisma/client";
import prisma from "../prismaClient";
import { bizDate, hhmm, isDate, minOn } from "../engine/rules";
import { graceOf, leadOf, maintState, repeatText, type Schedule } from "../engine/maintenance";
import { HttpError, badRequest, conflict, notFound } from "../lib/httpError";
import { logActivity } from "../lib/activity";
import { text } from "../lib/validate";
import { isReviewer, requireDuty, requireReviewer } from "./attendanceService";

type Body = Record<string, unknown>;
const schedule = (m: Maintenance): Schedule => m;
const whole = (v: unknown, min: number, max: number, label: string) => {
  if (!Number.isInteger(v) || (v as number) < min || (v as number) > max) throw badRequest(`${label} harus angka bulat ${min} sampai ${max}.`);
  return v as number;
};
const RANK = { late: 0, due: 1, next: 2 };

async function items(reviewer: boolean) {
  const today = bizDate(new Date());
  const rows = await prisma.maintenance.findMany({ where: { active: true, ...(reviewer ? {} : { kind: "mt" }) }, include: { logs: { where: { cancelled: false }, orderBy: { date: "desc" } } } });
  return rows.map((m) => {
    const s = schedule(m);
    const { current, missed, last } = maintState(s, m.logs, today);
    return {
      id: m.id, kind: m.kind, name: m.name, note: m.note, repeat: repeatText(s), due: current?.due ?? null, state: current?.state ?? ("done" as const), age: current?.age ?? 0, missed, last, grace: graceOf(s),
      canFinish: !!current && current.age >= -leadOf(s), doneToday: m.logs.filter((l) => l.date === today).map((l) => ({ id: l.id, by: l.staffName, at: hhmm(minOn(today, l.at)) })),
      ...(reviewer ? { cost: m.cost, vendor: m.vendor, every: m.every, unit: m.unit, firstDue: m.firstDue, weekday: m.weekday, window: m.window, version: m.version } : {}),
    };
  }).sort((a, b) => (a.due ? RANK[a.state as keyof typeof RANK] : 3) - (b.due ? RANK[b.state as keyof typeof RANK] : 3) || (a.due ?? "").localeCompare(b.due ?? "") || a.name.localeCompare(b.name));
}

export async function maintenancePage(staff: Staff) {
  const reviewer = await isReviewer(staff);
  const logs = reviewer ? await prisma.maintenanceLog.findMany({ where: { cancelled: false }, orderBy: [{ date: "desc" }, { at: "desc" }], take: 60, include: { item: { select: { name: true } } } }) : [];
  return {
    today: bizDate(new Date()), reviewer, items: await items(reviewer),
    logs: logs.map((l) => ({ id: l.id, name: l.item.name, date: l.date, due: l.due, cost: l.cost, vendor: l.vendor, note: l.note, by: l.staffName })),
  };
}

/** Untuk halaman Tugas: jumlah yang perlu dikerjakan hari ini. */
export async function maintenanceBrief(reviewer: boolean) {
  const todo = (await items(reviewer)).filter((i) => i.state === "late" || i.state === "due");
  return { todo: todo.length, late: todo.filter((i) => i.state === "late").length, names: todo.slice(0, 3).map((i) => i.name) };
}
export const maintenanceTodo = async () => (await items(true)).filter((i) => i.canFinish);

export async function finishMaintenance(staff: Staff, id: string, b: Body) {
  const reviewer = await isReviewer(staff);
  if (!reviewer) await requireDuty(staff.id);
  const now = new Date();
  const today = bizDate(now);
  const date = b.date === undefined ? today : b.date;
  if (!isDate(date) || date > today) throw badRequest("Tanggal pengerjaan tidak boleh di masa depan.");
  if (date !== today && !reviewer) throw new HttpError(403, "Catatan susulan diisi head atau admin.");
  const m = await prisma.maintenance.findUnique({ where: { id }, include: { logs: { where: { cancelled: false } } } });
  if (!m || !m.active) throw notFound("Jadwal ini tidak ditemukan.");
  if (m.kind === "lg" && !reviewer) throw new HttpError(403, "Langganan dicatat head atau admin.");
  const s = schedule(m);
  const { current } = maintState(s, m.logs, today);
  if (!current || current.due !== b.due) throw conflict("Jadwal ini sudah diselesaikan orang lain. Muat ulang halaman.");
  if (current.age < -leadOf(s)) throw badRequest("Belum waktunya dikerjakan.");
  const extra = reviewer ? { cost: b.cost === undefined ? 0 : whole(b.cost, 0, 1_000_000_000, "Biaya"), vendor: text(b.vendor, 60) } : {};
  try {
    await prisma.$transaction(async (tx) => {
      await tx.maintenanceLog.create({ data: { itemId: id, due: current.due, date, at: now, note: text(b.note, 300), staffId: staff.id, staffName: staff.name, ...extra } });
      await logActivity(tx, staff, { action: "create", entity: "maintenance_logs", entityId: id, summary: `Menyelesaikan ${m.name} (jadwal ${current.due})` });
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") throw conflict("Jadwal ini sudah diselesaikan orang lain. Muat ulang halaman.");
    throw e;
  }
}

export async function cancelMaintenanceLog(staff: Staff, id: string) {
  const l = await prisma.maintenanceLog.findUnique({ where: { id }, include: { item: true } });
  if (!l || l.cancelled) throw notFound("Catatan ini tidak ditemukan.");
  if (!(await isReviewer(staff)) && !(l.staffId === staff.id && bizDate(l.at) === bizDate(new Date()))) throw new HttpError(403, "Hanya pencatatnya di hari yang sama, head, atau admin yang bisa membatalkan.");
  await prisma.$transaction([
    prisma.maintenanceLog.update({ where: { id }, data: { cancelled: true, key: randomUUID() } }),
    logActivity(prisma, staff, { action: "delete", entity: "maintenance_logs", entityId: l.itemId, summary: `Membatalkan selesai ${l.item.name} (jadwal ${l.due}, ${l.staffName})` }),
  ]);
}

async function read(b: Body, id?: string) {
  if (b.kind !== "mt" && b.kind !== "lg") throw badRequest("Pilih maintenance atau langganan.");
  const name = text(b.name, 60, "Nama");
  if (await prisma.maintenance.count({ where: { active: true, name: { equals: name, mode: "insensitive" }, ...(id ? { NOT: { id } } : {}) } })) throw conflict("Nama ini sudah ada.");
  if (!isDate(b.firstDue)) throw badRequest("Isi tanggal jatuh tempo pertama.");
  const once = b.unit === "";
  if (!once && b.unit !== "d" && b.unit !== "m") throw badRequest("Pilih pengulangan.");
  return {
    kind: b.kind, name, firstDue: b.firstDue, unit: b.unit as string, every: once ? 0 : whole(b.every, 1, b.unit === "m" ? 24 : 365, "Pengulangan"),
    weekday: b.unit === "m" && b.weekday !== null && b.weekday !== undefined ? whole(b.weekday, 0, 6, "Hari") : null, window: whole(b.window ?? 0, 0, 60, "Batas pengerjaan"),
    cost: whole(b.cost ?? 0, 0, 1_000_000_000, "Biaya"), vendor: text(b.vendor, 60), note: text(b.note, 300),
  };
}

export async function createMaintenance(staff: Staff, b: Body) {
  await requireReviewer(staff);
  const data = await read(b);
  await prisma.$transaction(async (tx) => {
    const m = await tx.maintenance.create({ data: { ...data, since: data.firstDue } });
    await logActivity(tx, staff, { action: "create", entity: "maintenance", entityId: m.id, summary: `Menambah jadwal ${m.name}` });
  });
}

export async function updateMaintenance(staff: Staff, id: string, b: Body) {
  await requireReviewer(staff);
  const old = await prisma.maintenance.findUnique({ where: { id } });
  if (!old || !old.active) throw notFound("Jadwal ini tidak ditemukan.");
  const remove = b.remove === true;
  const data = remove ? { active: false } : await read(b, id);
  const today = bizDate(new Date());
  // Jadwal yang diubah dihitung mulai hari ini, supaya tidak muncul tunggakan dari pola barunya.
  const moved = !remove && (["every", "unit", "firstDue", "weekday"] as const).some((k) => (data as Partial<Maintenance>)[k] !== old[k]);
  const first = (data as Partial<Maintenance>).firstDue ?? old.firstDue;
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.maintenance.updateMany({ where: { id, version: typeof b.version === "number" ? b.version : -1 }, data: { ...data, version: { increment: 1 }, ...(moved ? { since: first > today ? first : today } : {}) } });
    if (!count) throw conflict("Jadwal ini baru saja diubah orang lain. Muat ulang lalu coba lagi.");
    const changes = Object.fromEntries(Object.entries(data).filter(([k, v]) => old[k as keyof Maintenance] !== v).map(([k, v]) => [k, [old[k as keyof Maintenance], v] as [unknown, unknown]]));
    await logActivity(tx, staff, { action: remove ? "delete" : "update", entity: "maintenance", entityId: id, summary: `${remove ? "Menghapus" : "Mengubah"} jadwal ${old.name}`, changes });
  });
}
