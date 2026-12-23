// Cadangan seluruh data sebagai satu berkas .json.gz, dan pemulihannya ke database kosong.
// Tidak ikut: PIN, sesi, perangkat, dan foto nota.

import { Prisma } from "@prisma/client";
import { gunzipSync, gzipSync } from "zlib";
import prisma from "../prismaClient";
import { type Actor, logActivity } from "../lib/activity";
import { hashSecret, randomPin } from "../lib/secret";

type Row = Record<string, unknown>;
type Table = { findMany(): Promise<Row[]>; count(): Promise<number>; createMany(a: { data: Row[] }): Promise<unknown>; deleteMany(): Promise<unknown> };
export type Backup = { app: string; format: number; madeAt: string; tables: Record<string, Row[]> };

const MAX_UNZIPPED = 200 * 1024 * 1024; // berkas kecil yang mengembang sangat besar ditolak
const APP = "operasional-kopi-parang";
const SKIP = ["Session", "Device", "Throttle", "Photo"];
export const tableOf = (db: Prisma.TransactionClient, model: string) => (db as unknown as Record<string, Table>)[model[0].toLowerCase() + model.slice(1)];

/** Tabel induk lebih dulu, supaya baris anak selalu menemukan rujukannya. */
export function tablesInOrder() {
  const left = Prisma.dmmf.datamodel.models.filter((m) => !SKIP.includes(m.name));
  const out: string[] = [];
  while (left.length) {
    const i = left.findIndex((m) => m.fields.every((f) => !f.relationFromFields?.length || SKIP.includes(f.type) || out.includes(f.type)));
    if (i < 0) throw new Error("Urutan tabel tidak bisa ditentukan.");
    out.push(left.splice(i, 1)[0].name);
  }
  return out;
}

export async function makeBackup(actor: Actor) {
  await logActivity(prisma, actor, { action: "export", entity: "backup", summary: "Mengunduh cadangan data" });
  // Satu potret waktu yang sama untuk semua tabel.
  const tables = await prisma.$transaction(async (tx) => {
    const out: Backup["tables"] = {};
    for (const t of tablesInOrder()) out[t] = await tableOf(tx, t).findMany();
    return out;
  }, { isolationLevel: "RepeatableRead", timeout: 60_000 });
  tables.Staff = tables.Staff.map(({ pinHash, failedLogins, lockedUntil, ...s }) => s);
  // Sisa kode kedai dari versi lama. Sudah tidak dipakai.
  tables.Setting = tables.Setting.filter((s) => s.key !== "shopCodeHash");
  for (const t of ["Purchase", "Report"]) tables[t] = tables[t].map((r) => ({ ...r, photoId: null }));
  return gzipSync(JSON.stringify({ app: APP, format: 1, madeAt: new Date().toISOString(), tables } satisfies Backup));
}

export function readBackup(file: Buffer): Backup {
  let b: Backup;
  try {
    b = JSON.parse((file[0] === 0x1f ? gunzipSync(file, { maxOutputLength: MAX_UNZIPPED }) : file).toString("utf8"));
  } catch {
    throw new Error("Berkas ini rusak atau bukan cadangan Operasional Kopi Parang.");
  }
  if (b?.app !== APP || b.format !== 1 || !b.tables?.Staff?.length || !Object.values(b.tables).every(Array.isArray)) throw new Error("Berkas ini bukan cadangan Operasional Kopi Parang.");
  return b;
}

export function assertKnownTables(b: Backup) {
  const order = tablesInOrder();
  const unknown = Object.keys(b.tables).filter((t) => !order.includes(t));
  if (unknown.length) throw new Error(`Cadangan ini dari versi aplikasi yang lebih baru (${unknown.join(", ")}). Perbarui aplikasinya dulu.`);
}

export async function insertTables(tx: Prisma.TransactionClient, tables: Backup["tables"]) {
  for (const t of tablesInOrder()) {
    const rows = (tables[t] ?? []).map((r) => Object.fromEntries(Object.entries(r).filter(([, v]) => v !== null)));
    for (let i = 0; i < rows.length; i += 1000) await tableOf(tx, t).createMany({ data: rows.slice(i, i + 1000) });
  }
}

/** Semua masuk atau tidak sama sekali. Admin aktif mendapat PIN awal baru, staf lain menunggu PIN dari admin. */
export async function restoreBackup(b: Backup) {
  assertKnownTables(b);
  const admins = b.tables.Staff.filter((s) => s.level === "admin" && s.active);
  if (!admins.length) throw new Error("Tidak ada admin aktif di cadangan ini.");
  const pins = new Map(admins.map((s) => [s.id, { name: String(s.name), pin: randomPin() }]));
  const staff = await Promise.all(b.tables.Staff.map(async (s) => ({ ...s, mustChangePin: true, pinHash: pins.has(s.id) ? await hashSecret(pins.get(s.id)!.pin) : "belum-ada-pin" })));
  await prisma.$transaction(async (tx) => {
    for (const t of tablesInOrder()) if (await tableOf(tx, t).count()) throw new Error("Database tujuan sudah ada isinya. Pemulihan hanya untuk database kosong.");
    await insertTables(tx, { ...b.tables, Staff: staff });
  }, { timeout: 600_000 });
  return { pins: [...pins.values()], rows: Object.values(b.tables).reduce((n, l) => n + l.length, 0) };
}
