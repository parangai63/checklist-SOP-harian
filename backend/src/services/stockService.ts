// Stok bahan prepare: hitungan sisa saat closing, catatan prepare, dan daftar yang perlu dibuat.

import { randomUUID } from "crypto";
import type { Prisma, Staff, StockItem } from "@prisma/client";
import prisma from "../prismaClient";
import { addDays, bizDate, hhmm, isDate, minOn, type Shift } from "../engine/rules";
import { stockNeeds, type Quantities } from "../engine/stock";
import { HttpError, badRequest, conflict, notFound } from "../lib/httpError";
import { type Actor, type Changes, logActivity } from "../lib/activity";
import { actionTime, text } from "../lib/validate";
import { wastedPrep } from "./reportService";
import { covers, dutyOf, isHeadPost, isReviewer, requireDuty } from "./attendanceService";
import { recipeOfItems } from "./docService";

type StockStage = "cp" | "cl";
const STAGE: Record<StockStage, { label: string; shift: Shift }> = { cp: { label: "Closing pagi", shift: "pg" }, cl: { label: "Closing malam", shift: "sr" } };
// Menurut urutan closing, bukan jam simpan: koreksi closing pagi tidak boleh mengalahkan closing malam.
const LATEST: Prisma.StockCountOrderByWithRelationInput[] = [{ bizDate: "desc" }, { stage: "asc" }];
const TARGET_MIN = 10 * 60; // bahan bertarget selesai sebelum jam 10.00

export const activeItems = () => prisma.stockItem.findMany({ where: { active: true }, orderBy: [{ kind: "desc" }, { order: "asc" }, { id: "asc" }] });

/** Kode di label. Tanpa isian admin, dibuat dari id seperti app lama. */
const skuOf = (i: StockItem) => i.sku || `PRG-${i.id.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 8)}`;

const whole = (v: unknown, max: number, label: string) => {
  if (!Number.isInteger(v) || (v as number) < 0 || (v as number) > max) throw badRequest(`${label} harus angka bulat 0 sampai ${max}.`);
  return v as number;
};

/** Hitungan closing paling akhir dan kebutuhannya, sudah dikurangi yang dibuat sesudahnya. */
export async function currentStock(items: StockItem[]) {
  const [count] = await prisma.stockCount.findMany({ orderBy: LATEST, take: 1 });
  if (!count) return { count: null, needs: [], made: {} as Quantities };
  const logs = await prisma.prepLog.findMany({ where: { at: { gt: count.at }, cancelled: false } });
  const made: Quantities = {};
  for (const l of logs) made[l.itemId] = (made[l.itemId] ?? 0) + l.qty;
  for (const w of await wastedPrep(count.at)) if (w.itemId) made[w.itemId] = (made[w.itemId] ?? 0) - w.qty;
  return { count, made, needs: stockNeeds(items, count.values as Quantities, made) };
}

const countView = (c: { bizDate: string; stage: string; values: unknown; note: string; byName: string; at: Date; version: number }, items: StockItem[]) => ({
  bizDate: c.bizDate, stage: c.stage, label: STAGE[c.stage as StockStage].label, values: c.values as Quantities, note: c.note, byName: c.byName,
  at: hhmm(minOn(c.bizDate, c.at)), version: c.version, needs: stockNeeds(items, c.values as Quantities),
});

export async function stockPage(staff: Staff) {
  const now = new Date();
  const date = bizDate(now);
  const min = minOn(date, now);
  const [recipes, items, duty, counts, logs] = await Promise.all([
    recipeOfItems(),
    activeItems(), dutyOf(staff.id),
    prisma.stockCount.findMany({ orderBy: LATEST, take: 6 }),
    prisma.prepLog.findMany({ where: { bizDate: date, cancelled: false }, orderBy: { at: "desc" } }),
  ]);
  const { count, needs } = await currentStock(items);
  const weekday = String(new Date(`${date}T00:00:00Z`).getUTCDay());
  const targets = items.filter((i) => i.kind === "prepare" && i.targetDays.includes(weekday));
  return {
    bizDate: date,
    items: items.map((i) => ({ id: i.id, name: i.name, unit: i.unit, minimum: i.minimum, kind: i.kind, shelfDays: i.shelfDays, sku: skuOf(i) })),
    recipes, needs, from: count && { label: STAGE[count.stage as StockStage].label, bizDate: count.bizDate },
    stages: (["cp", "cl"] as StockStage[]).map((s) => {
      const c = counts.find((x) => x.bizDate === date && x.stage === s);
      return { stage: s, label: STAGE[s].label, count: c ? countView(c, items) : null, canFill: !!duty && (isHeadPost(duty) || covers(duty, STAGE[s].shift)) };
    }),
    currentStage: min < 15 * 60 ? "cp" : "cl",
    targets: targets.map((i) => {
      const made = logs.filter((l) => l.itemId === i.id);
      return { id: i.id, name: i.name, done: made.length > 0, onTime: made.some((l) => minOn(date, l.at) <= TARGET_MIN) };
    }),
    logs: logs.map((l) => ({ id: l.id, itemId: l.itemId, name: l.name, unit: l.unit, qty: l.qty, producedOn: l.producedOn, expiresOn: l.expiresOn, batch: l.batch, note: l.note, by: l.staffName, at: hhmm(minOn(date, l.at)), mine: l.staffId === staff.id })),
    onDuty: !!duty, reviewer: await isReviewer(staff),
    recent: counts.map((c) => countView(c, items)),
  };
}

export async function saveCount(staff: Staff, body: { stage?: unknown; values?: unknown; note?: unknown; version?: unknown; at?: unknown }) {
  const stage = body.stage as StockStage;
  if (stage !== "cp" && stage !== "cl") throw badRequest("Pilih closing pagi atau malam.");
  const duty = await requireDuty(staff.id);
  if (!isHeadPost(duty) && !covers(duty, STAGE[stage].shift)) throw new HttpError(403, `Kamu tidak bertugas saat ${STAGE[stage].label.toLowerCase()}.`);
  const input = (body.values ?? {}) as Record<string, unknown>;
  const items = await activeItems();
  const left = items.filter((i) => input[i.id] === undefined || input[i.id] === null);
  if (left.length) throw badRequest(`${left.length} bahan belum diisi: ${left.slice(0, 3).map((i) => i.name).join(", ")}${left.length > 3 ? ", dan lainnya" : ""}. Isi 0 kalau habis.`);
  const values = Object.fromEntries(items.map((i) => [i.id, whole(input[i.id], 999, i.name)]));
  const note = text(body.note, 300);
  const key = { bizDate: duty.bizDate, stage };
  await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(4200, 4)`;
    const old = await tx.stockCount.findUnique({ where: { bizDate_stage: key } });
    if ((old?.version ?? 0) !== body.version) throw conflict("Stok ini baru saja disimpan orang lain. Muat ulang lalu cek lagi.");
    const data = { values, note, byName: staff.name, at: actionTime(body.at, duty.clockIn) };
    if (!old) return void (await tx.stockCount.create({ data: { ...key, ...data } }));
    await tx.stockCount.update({ where: { bizDate_stage: key }, data: { ...data, version: { increment: 1 } } });
    const was = old.values as Quantities;
    const changes: Changes = Object.fromEntries(items.filter((i) => was[i.id] !== values[i.id]).map((i) => [i.name, [was[i.id] ?? "-", values[i.id]]]));
    if (Object.keys(changes).length) await logActivity(tx, staff, { action: "update", entity: "stock_counts", entityId: `${key.bizDate}|${stage}`, summary: `Mengubah stok ${STAGE[stage].label.toLowerCase()} ${key.bizDate}`, changes });
  });
}

export async function addPrep(staff: Staff, body: { itemId?: unknown; qty?: unknown; producedOn?: unknown; expiresOn?: unknown; batch?: unknown; note?: unknown }) {
  const duty = await requireDuty(staff.id);
  const item = typeof body.itemId === "string" ? await prisma.stockItem.findUnique({ where: { id: body.itemId } }) : null;
  if (!item?.active || item.kind !== "prepare") throw badRequest("Pilih bahan yang dibuat.");
  const qty = whole(body.qty, 999, "Jumlah");
  if (!qty) throw badRequest("Jumlah minimal 1.");
  const producedOn = body.producedOn ?? duty.bizDate;
  if (!isDate(producedOn) || producedOn > duty.bizDate || producedOn < addDays(duty.bizDate, -7)) throw badRequest("Tanggal produksi harus dalam 7 hari terakhir.");
  const expiresOn = body.expiresOn || (item.shelfDays ? addDays(producedOn, item.shelfDays) : null);
  if (expiresOn !== null && (!isDate(expiresOn) || expiresOn < producedOn)) throw badRequest("Tanggal kedaluwarsa harus setelah tanggal produksi.");
  await prisma.prepLog.create({
    data: {
      bizDate: duty.bizDate, itemId: item.id, name: item.name, unit: item.unit, qty, producedOn, expiresOn, batch: text(body.batch, 30), note: text(body.note, 200),
      staffId: staff.id, staffName: staff.name, at: new Date(),
    },
  });
}

export async function cancelPrep(staff: Staff, id: string) {
  const l = await prisma.prepLog.findUnique({ where: { id } });
  if (!l || l.cancelled) throw notFound("Catatan prepare tidak ditemukan.");
  if (!(l.staffId === staff.id && l.bizDate === bizDate(new Date())) && !(await isReviewer(staff))) throw new HttpError(403, "Hanya pencatatnya di hari yang sama, head, atau admin yang bisa menghapus.");
  await prisma.$transaction([
    prisma.prepLog.update({ where: { id }, data: { cancelled: true } }),
    logActivity(prisma, staff, { action: "delete", entity: "prep_logs", entityId: id, summary: `Menghapus catatan prepare ${l.name} ${l.qty} ${l.unit} (${l.staffName}, ${l.bizDate})` }),
  ]);
}

/** Dipakai serah terima: stok yang ditinggalkan satu shift. */
export async function shiftStock(date: string, shift: Shift) {
  const [items, c] = await Promise.all([activeItems(), prisma.stockCount.findUnique({ where: { bizDate_stage: { bizDate: date, stage: shift === "pg" ? "cp" : "cl" } } })]);
  return c ? { byName: c.byName, note: c.note, needs: stockNeeds(items, c.values as Quantities) } : null;
}

// ---------- pengaturan admin ----------

type ItemBody = { name?: unknown; unit?: unknown; minimum?: unknown; kind?: unknown; shelfDays?: unknown; targetDays?: unknown; sku?: unknown; active?: unknown; version?: unknown };
function cleanItem(b: ItemBody) {
  const kind = b.kind === "extra" ? "extra" : "prepare";
  const days = typeof b.targetDays === "string" ? [...new Set(b.targetDays.replace(/[^0-6]/g, ""))].sort().join("") : "";
  return {
    name: text(b.name, 40, "Nama bahan"), unit: text(b.unit, 12) || "batch", kind, minimum: whole(b.minimum ?? 0, 999, "Minimum"),
    shelfDays: kind === "extra" ? 0 : whole(b.shelfDays ?? 0, 365, "Umur simpan"), targetDays: kind === "extra" ? "" : days, active: b.active !== false,
    sku: kind === "extra" ? "" : text(b.sku, 20),
  };
}
const lock = (tx: Prisma.TransactionClient) => tx.$executeRaw`SELECT pg_advisory_xact_lock(4200, 5)`;
async function assertFree(tx: Prisma.TransactionClient, name: string, exceptId = "") {
  if (await tx.stockItem.findFirst({ where: { name: { equals: name, mode: "insensitive" }, NOT: { id: exceptId } } })) throw conflict(`Bahan "${name}" sudah ada.`);
}

export const listItems = () => prisma.stockItem.findMany({ orderBy: [{ active: "desc" }, { kind: "desc" }, { order: "asc" }, { id: "asc" }] });

export async function createItem(b: ItemBody, actor: Actor) {
  const data = cleanItem(b);
  await prisma.$transaction(async (tx) => {
    await lock(tx);
    await assertFree(tx, data.name);
    const { _max } = await tx.stockItem.aggregate({ _max: { order: true } });
    const i = await tx.stockItem.create({ data: { id: `s-${randomUUID()}`, ...data, order: (_max.order ?? 0) + 10 } });
    await logActivity(tx, actor, { action: "create", entity: "stock_items", entityId: i.id, summary: `Menambah bahan "${data.name}"` });
  });
}

export async function updateItem(id: string, b: ItemBody, actor: Actor) {
  const data = cleanItem(b);
  await prisma.$transaction(async (tx) => {
    await lock(tx);
    const old = await tx.stockItem.findUnique({ where: { id } });
    if (!old) throw notFound("Bahan tidak ditemukan.");
    if (old.version !== b.version) throw conflict("Bahan ini baru saja diubah orang lain. Muat ulang lalu coba lagi.");
    await assertFree(tx, data.name, id);
    const labels = { name: "Nama", unit: "Satuan", minimum: "Minimum", kind: "Jenis", shelfDays: "Umur simpan", targetDays: "Hari target", sku: "Kode label", active: "Aktif" } as const;
    const changes: Changes = {};
    for (const k of Object.keys(labels) as (keyof typeof labels)[]) if (old[k] !== data[k]) changes[labels[k]] = [old[k], data[k]];
    if (!Object.keys(changes).length) return;
    await tx.stockItem.update({ where: { id }, data: { ...data, version: { increment: 1 } } });
    await logActivity(tx, actor, { action: "update", entity: "stock_items", entityId: id, summary: `Mengubah bahan "${old.name}"`, changes });
  });
}
