// Barang titipan supplier (pastry, tiramisu): restok, return, hitung sisa, terjual, dan tagihan.
// Hitung sisa juga masuk otomatis dari tutup kasir yang dikirim.

import { randomUUID } from "crypto";
import type { Cash, Prisma, Run, Staff, Supplier, SupplyEntry } from "@prisma/client";
import prisma from "../prismaClient";
import { addDays, atMin, bizDate, hhmm, isDate, minOn, parseBizTime } from "../engine/rules";
import { soldBetween, sum, supplyNow, type Entry, type Quantities } from "../engine/stock";
import { HttpError, badRequest, conflict, notFound } from "../lib/httpError";
import { type Actor, type Changes, logActivity } from "../lib/activity";
import { text } from "../lib/validate";
import { isReviewer, requireDuty } from "./attendanceService";

export type SupplierItem = { id: string; name: string; price: number | null; active: boolean };
export const itemsOf = (s: Supplier) => s.items as unknown as SupplierItem[];
const asEntries = (l: SupplyEntry[]) => l as unknown as (Entry & SupplyEntry)[];
export const SUPPLY_LABEL = { in: "Restok masuk", return: "Return ke supplier", count: "Hitung sisa" } as const;

export const activeSuppliers = () => prisma.supplier.findMany({ where: { active: true }, orderBy: [{ order: "asc" }, { id: "asc" }] });

/** Bentuk yang dipakai formulir tutup kasir. */
export async function cashSupplies() {
  return (await activeSuppliers()).map((s) => ({ id: s.id, label: `${s.label} (${s.name})`, unit: s.unit, items: itemsOf(s).filter((i) => i.active).map(({ id, name }) => ({ id, name })) }));
}

export const entriesOf = async (supplierId: string) => asEntries(await prisma.supplyEntry.findMany({ where: { supplierId, cancelled: false } }));

function status(s: Supplier, entries: (Entry & SupplyEntry)[], today: string) {
  const now = supplyNow(entries);
  const lastIn = entries.filter((e) => e.type === "in").map((e) => e.bizDate).sort().at(-1) ?? null;
  const nextIn = lastIn && s.intervalDays ? addDays(lastIn, s.intervalDays) : null;
  return {
    id: s.id, name: s.name, label: s.label, unit: s.unit, minimum: s.minimum, perDelivery: s.perDelivery,
    items: itemsOf(s).filter((i) => i.active || now?.quantities[i.id]).map((i) => ({ id: i.id, name: i.name, active: i.active, now: now ? (now.quantities[i.id] ?? 0) : null })),
    total: now?.total ?? null, level: !now ? "unknown" : now.total === 0 ? "empty" : now.total < s.minimum ? "low" : "ok",
    counted: now && { bizDate: now.counted.bizDate, at: hhmm(minOn(now.counted.bizDate, now.counted.at)), by: now.counted.staffName, fromCash: now.counted.source === "cash" },
    lastIn, nextIn, due: !!nextIn && nextIn <= today,
  };
}

export async function supplyList() {
  const today = bizDate(new Date());
  return Promise.all((await activeSuppliers()).map(async (s) => status(s, await entriesOf(s.id), today)));
}

export async function findSupplier(id: string) {
  const s = await prisma.supplier.findUnique({ where: { id } });
  if (!s) throw notFound("Supplier tidak ditemukan.");
  return s;
}

export async function supplyPage(staff: Staff, id: string, q: { from?: unknown; to?: unknown }) {
  const s = await findSupplier(id);
  const today = bizDate(new Date());
  const to = isDate(q.to) && q.to <= today ? q.to : today;
  const from = isDate(q.from) && q.from <= to ? q.from : addDays(to, -6);
  const [entries, reviewer] = await Promise.all([entriesOf(id), isReviewer(staff)]);
  const sold = soldBetween(entries, from, to);
  const items = itemsOf(s);
  const name = (i: string) => items.find((x) => x.id === i)?.name ?? "Barang lama";
  const rank = (i: string) => items.findIndex((x) => x.id === i);
  const price = (i: string) => items.find((x) => x.id === i)?.price ?? s.price ?? null;
  const lines = Object.entries(sold.lines).map(([item, l]) => ({ item, name: name(item), ...l })).sort((a, b) => b.sold - a.sold || a.name.localeCompare(b.name));
  return {
    today, reviewer, supplier: status(s, entries, today),
    entries: [...entries].sort((a, b) => b.at.getTime() - a.at.getTime()).slice(0, 30).map((e) => ({
      id: e.id, type: e.type, label: SUPPLY_LABEL[e.type], bizDate: e.bizDate, at: hhmm(minOn(e.bizDate, e.at)), by: e.staffName, total: sum(e.quantities), batch: e.batch, note: e.note, fromCash: e.source === "cash",
      items: Object.entries(e.quantities as Quantities).filter(([, n]) => n > 0).sort(([a], [b]) => rank(a) - rank(b)).map(([i, n]) => ({ name: name(i), n })),
      canDelete: e.source !== "cash" && (reviewer || (e.staffId === staff.id && e.bizDate === today)),
    })),
    report: {
      from, to, pairs: sold.pairs, lines, mismatches: sold.mismatches.map((m) => ({ ...m, name: name(m.item) })),
      // Harga hanya untuk head dan admin.
      bill: reviewer ? { total: lines.reduce((n, l) => n + l.sold * (price(l.item) ?? 0), 0), unpriced: lines.filter((l) => l.sold && price(l.item) === null).map((l) => l.name) } : null,
    },
  };
}

function readQuantities(v: unknown, items: SupplierItem[], full: boolean): Quantities {
  const input = (v ?? {}) as Record<string, unknown>;
  const out: Quantities = {};
  const missing: string[] = [];
  for (const i of items.filter((x) => x.active)) {
    const n = input[i.id];
    if (n === undefined || n === null || n === "") {
      if (full) missing.push(i.name);
      continue;
    }
    if (!Number.isInteger(n) || (n as number) < 0 || (n as number) > 9999) throw badRequest(`${i.name} harus angka bulat.`);
    if (full || n) out[i.id] = n as number;
  }
  if (missing.length) throw badRequest(`${missing.length} jenis belum diisi. Isi 0 kalau habis.`);
  return out;
}

export async function addEntry(staff: Staff, id: string, body: { type?: unknown; quantities?: unknown; batch?: unknown; note?: unknown; date?: unknown; time?: unknown }) {
  const s = await findSupplier(id);
  if (!s.active) throw badRequest("Supplier ini sudah nonaktif.");
  const type = body.type as keyof typeof SUPPLY_LABEL;
  if (typeof body.type !== "string" || !Object.hasOwn(SUPPLY_LABEL, body.type)) throw badRequest("Pilih restok, return, atau hitung sisa.");
  const reviewer = await isReviewer(staff);
  if (!reviewer) await requireDuty(staff.id);
  const quantities = readQuantities(body.quantities, itemsOf(s), type === "count");
  if (type !== "count" && !sum(quantities)) throw badRequest("Isi jumlahnya dulu.");
  const now = new Date();
  let date = bizDate(now);
  let at = now;
  if (body.date || body.time) { // catatan susulan
    if (!reviewer) throw new HttpError(403, "Catatan susulan hanya bisa diisi head atau admin.");
    const min = parseBizTime(body.time);
    if (!isDate(body.date) || min === null) throw badRequest("Isi tanggal dan jam kejadiannya.");
    date = body.date;
    at = atMin(date, min);
    if (at > now || date < addDays(bizDate(now), -31)) throw badRequest("Waktu kejadian harus dalam 31 hari terakhir.");
  }
  const e = { type, quantities, batch: text(body.batch, 40), note: text(body.note, 200), bizDate: date, at };
  await prisma.$transaction(async (tx) => {
    const r = await tx.supplyEntry.create({ data: { supplierId: id, ...e, staffId: staff.id, staffName: staff.name, source: "manual" } });
    await logActivity(tx, staff, { action: "create", entity: "supply_entries", entityId: r.id, summary: `${SUPPLY_LABEL[type]} ${s.label} ${sum(quantities)} ${s.unit}${body.date ? `, susulan untuk ${date} ${hhmm(minOn(date, at))}` : ""}` });
  });
}

export async function cancelEntry(staff: Staff, entryId: string) {
  const e = await prisma.supplyEntry.findUnique({ where: { id: entryId }, include: { supplier: true } });
  if (!e || e.cancelled) throw notFound("Catatan ini tidak ditemukan.");
  if (e.source === "cash") throw badRequest("Catatan ini berasal dari tutup kasir. Catat hitung sisa baru kalau angkanya salah.");
  if (!(e.staffId === staff.id && e.bizDate === bizDate(new Date())) && !(await isReviewer(staff))) throw new HttpError(403, "Hanya pencatatnya di hari yang sama, head, atau admin yang bisa menghapus.");
  await prisma.$transaction([
    prisma.supplyEntry.update({ where: { id: entryId }, data: { cancelled: true } }),
    logActivity(prisma, staff, { action: "delete", entity: "supply_entries", entityId: entryId, summary: `Menghapus ${SUPPLY_LABEL[e.type as keyof typeof SUPPLY_LABEL].toLowerCase()} ${e.supplier.label} ${sum(e.quantities as Quantities)} ${e.supplier.unit} (${e.staffName}, ${e.bizDate})` }),
  ]);
}

/** Tutup kasir dikirim: sisa yang dihitung kasir menjadi hitungan stok. Kirim ulang memperbarui angka, bukan waktunya. */
export async function syncFromCash(tx: Prisma.TransactionClient, r: Run & { cash: Cash | null }, staff: Staff) {
  if (r.stage !== "tk" || !r.cash) return;
  const left = r.cash.supplies as Quantities;
  for (const s of await tx.supplier.findMany({ where: { active: true } })) {
    const quantities = Object.fromEntries(itemsOf(s).filter((i) => left[i.id] !== undefined).map((i) => [i.id, left[i.id]]));
    if (!Object.keys(quantities).length) continue;
    const id = `cash-${r.id}-${s.id}`;
    await tx.supplyEntry.upsert({
      where: { id }, update: { quantities },
      create: { id, supplierId: s.id, type: "count", bizDate: r.bizDate, at: new Date(), quantities, staffId: staff.id, staffName: staff.name, source: "cash" },
    });
  }
}

// ---------- pengaturan admin ----------

type SupplierBody = Record<"name" | "label" | "unit" | "intervalDays" | "minimum" | "perDelivery" | "price" | "items" | "active" | "version", unknown>;
const num = (v: unknown, max: number, label: string) => {
  if (!Number.isInteger(v) || (v as number) < 0 || (v as number) > max) throw badRequest(`${label} harus angka bulat 0 sampai ${max.toLocaleString("id-ID")}.`);
  return v as number;
};
const price = (v: unknown, label: string) => (v === null || v === undefined || v === "" ? null : num(v, 10_000_000, label));

function cleanSupplier(b: Partial<SupplierBody>, old: SupplierItem[]) {
  const list = Array.isArray(b.items) ? (b.items as Partial<SupplierItem>[]) : [];
  const items: SupplierItem[] = list.map((i) => {
    const name = text(i.name, 40, "Nama jenis barang");
    // ID lama dipertahankan; ID yang tidak dikenal diganti baru supaya tidak menabrak riwayat barang lain.
    return { id: old.some((o) => o.id === i.id) ? i.id! : `i-${randomUUID()}`, name, price: price(i.price, `Harga ${name}`), active: i.active !== false };
  });
  for (const o of old) if (!items.some((i) => i.id === o.id)) items.push({ ...o, active: false });
  const live = items.filter((i) => i.active);
  if (!live.length) throw badRequest("Isi minimal satu jenis barang.");
  if (live.length > 24) throw badRequest("Maksimal 24 jenis barang.");
  if (new Set(live.map((i) => i.name.toLowerCase())).size !== live.length) throw badRequest("Ada nama jenis barang yang sama.");
  return {
    name: text(b.name, 30, "Nama supplier"), label: text(b.label, 20, "Jenis barang"), unit: text(b.unit, 10) || "pcs", intervalDays: num(b.intervalDays ?? 0, 60, "Jarak restok"),
    minimum: num(b.minimum ?? 0, 999, "Minimum"), perDelivery: num(b.perDelivery ?? 0, 999, "Isi per kirim"), price: price(b.price, "Harga umum"), items, active: b.active !== false,
  };
}

export const listSuppliers = () => prisma.supplier.findMany({ orderBy: [{ active: "desc" }, { order: "asc" }, { id: "asc" }] });

export async function createSupplier(b: Partial<SupplierBody>, actor: Actor) {
  const { items, ...data } = cleanSupplier(b, []);
  const { _max } = await prisma.supplier.aggregate({ _max: { order: true } });
  const id = `v-${randomUUID()}`;
  await prisma.$transaction([
    prisma.supplier.create({ data: { id, ...data, items: items as unknown as Prisma.InputJsonArray, order: (_max.order ?? 0) + 10 } }),
    logActivity(prisma, actor, { action: "create", entity: "suppliers", entityId: id, summary: `Menambah supplier "${data.name}" (${data.label})` }),
  ]);
}

export async function updateSupplier(id: string, b: Partial<SupplierBody>, actor: Actor) {
  const old = await findSupplier(id);
  const { items, ...data } = cleanSupplier(b, itemsOf(old));
  const labels = { name: "Nama", label: "Jenis barang", unit: "Satuan", intervalDays: "Jarak restok", minimum: "Minimum", perDelivery: "Isi per kirim", price: "Harga umum", active: "Aktif" } as const;
  const changes: Changes = {};
  for (const k of Object.keys(labels) as (keyof typeof labels)[]) if (old[k] !== data[k]) changes[labels[k]] = [old[k], data[k]];
  const show = (l: SupplierItem[]) => l.filter((i) => i.active).map((i) => `${i.name}${i.price === null ? "" : ` ${i.price}`}`).join(", ");
  if (show(itemsOf(old)) !== show(items)) changes.Barang = [show(itemsOf(old)), show(items)];
  if (!Object.keys(changes).length) return;
  await prisma.$transaction(async (tx) => {
    const { count } = await tx.supplier.updateMany({
      where: { id, version: typeof b.version === "number" ? b.version : -1 },
      data: { ...data, items: items as unknown as Prisma.InputJsonArray, version: { increment: 1 } },
    });
    if (!count) throw conflict("Supplier ini baru saja diubah orang lain. Muat ulang lalu coba lagi.");
    await logActivity(tx, actor, { action: "update", entity: "suppliers", entityId: id, summary: `Mengubah supplier "${old.name}"`, changes });
  });
}
