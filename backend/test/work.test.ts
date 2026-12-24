// Absensi, checklist, dan approval lewat HTTP dengan jam tiruan dan PostgreSQL sungguhan.

import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { AddressInfo } from "net";
import type { Server } from "http";
import app from "../src/app";
import prisma from "../src/prismaClient";
import { gunzipSync, inflateRawSync } from "zlib";
import { hashSecret, tokenId } from "../src/lib/secret";
import { Prisma } from "@prisma/client";
import { readBackup, restoreBackup } from "../src/services/backupService";
import { KEPT_TABLES, RECORD_TABLES } from "../src/services/resetService";

const PIN = "25802580";
const D = "2026-12-17";
const SHOP = { lat: -7.79, lng: 110.36 };
const near = { lat: -7.7903, lng: 110.36, accuracy: 20 };
const far = { lat: -7.8, lng: 110.36, accuracy: 20 };
let server: Server;
let base: string;
let pinHash: string;

/** Jam WIB. "+01:00" berarti jam 01.00 esok harinya. */
const at = (hm: string, date = D) => {
  const next = hm.startsWith("+");
  vi.setSystemTime(new Date(Date.parse(`${date}T${hm.replace("+", "")}:00+07:00`) + (next ? 86_400_000 : 0)));
};

beforeAll(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  server = app.listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  pinHash = await hashSecret(PIN);
});
afterAll(async () => {
  vi.useRealTimers();
  server.close();
  await prisma.$disconnect();
});

const PEOPLE = [["admin", "admin"], ["hana", "head"], ["heri", "head"], ["sena", "senior"], ["juno", "junior"], ["jeje", "junior"]] as const;
type Who = (typeof PEOPLE)[number][0];

beforeEach(async () => {
  at("06:00");
  await prisma.$executeRaw`TRUNCATE staff, devices, sessions, settings, activity_logs, attendances, tasks, runs, ticks, cash, handovers, handover_reads, day_notes, stock_items, stock_counts, prep_logs, suppliers, supply_entries, wallet_entries, purchases, reports, photos, patrol_checks, refills, rests, docs, doc_logs, coffee_lines, calibrations, maintenance, maintenance_logs, events, event_reads, customers, bean_notes CASCADE`;
  await prisma.setting.create({ data: { key: "shopLocation", value: { ...SHOP, radius: 100 } } });
  await prisma.staff.createMany({ data: PEOPLE.map(([n, level]) => ({ id: n, name: n, level, pinHash, mustChangePin: false, canSubHead: n === "sena" })) });
  await prisma.device.createMany({ data: [{ id: tokenId("tablet"), label: "Tablet", isShop: true }, { id: tokenId("hp"), label: "HP" }] });
  await prisma.session.createMany({
    data: PEOPLE.flatMap(([n]) => ["tablet", "hp"].map((d) => ({ id: tokenId(`${n}-${d}`), staffId: n, deviceId: tokenId(d), expiresAt: new Date("2027-01-30") }))),
  });
  await prisma.stockItem.createMany({ data: [{ id: "sdk", name: "Sandikala", minimum: 3, shelfDays: 2, targetDays: "4", order: 1 }, { id: "foam", name: "Cold foam", order: 2 }, { id: "lama", name: "Lama", order: 3, active: false }] });
  await prisma.supplier.create({ data: { id: "bs", name: "Buttersome", label: "Pastry", intervalDays: 4, minimum: 6, price: 10_000, order: 1, items: [{ id: "cr", name: "Croissant", price: 15_000, active: true }, { id: "rs", name: "Raisin", price: null, active: true }] } });
  const t = (id: string, stage: string, area: string, order: number, o = {}) => ({ id, stage, area, group: "G", title: `Tugas ${id}`, order, ...o });
  await prisma.task.createMany({
    data: [t("a", "op", "bar", 1), t("b", "op", "bar", 2), t("lama", "op", "bar", 3, { toDate: D }), t("nanti", "op", "bar", 4, { fromDate: "2026-12-18" }),
      t("c", "cl", "bar", 5), t("p1", "op", "pri", 6), t("p2", "cl", "pri", 7), t("h", "op", "hd", 8), t("r", "ru", "gst", 9), t("cp1", "cp", "bar", 10), t("k1", "bk", "ksr", 11), t("k2", "tk", "ksr", 12)],
  });
});

async function call(who: Who, method: string, path: string, body?: unknown, device = "tablet") {
  const res = await fetch(base + path, {
    method, headers: { "Content-Type": "application/json", "X-Device-Token": device, Authorization: `Bearer ${who}-${device}` },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const s = await res.text();
  return { status: res.status, body: s ? JSON.parse(s) : null };
}
const ok = async (...a: Parameters<typeof call>) => {
  const r = await call(...a);
  expect(r.status, JSON.stringify(r.body)).toBeLessThan(300);
  return r.body;
};
const masuk = (who: Who, jobHour = "pg", position = "br") => ok(who, "POST", "/attendance/check-in", { jobHour, position });
const att = (staffId: string) => prisma.attendance.findFirstOrThrow({ where: { staffId, cancelled: false }, orderBy: { createdAt: "desc" } });
const BAR = { shift: "pg", stage: "op", area: "bar" };
const detail = (who: Who, d = BAR) => ok(who, "GET", `/runs?${new URLSearchParams(d)}`);
async function mulai(who: Who, d = BAR) {
  await ok(who, "POST", "/runs", d);
  return (await detail(who, d)).run.id as string;
}
const centang = (who: Who, run: string, task: string, body: object = { status: "done" }) => call(who, "PUT", `/runs/${run}/ticks/${task}`, body);
async function kirim(who: Who) {
  const run = await mulai(who);
  await centang(who, run, "a");
  await centang(who, run, "b");
  await ok(who, "POST", `/runs/${run}/submit`);
  return run;
}

describe("absen masuk dan lokasi", () => {
  it("ditolak sebelum dibuka, untuk admin, posisi yang tidak boleh, dan absen ganda bersamaan", async () => {
    at("05:29");
    expect((await call("juno", "POST", "/attendance/check-in", { jobHour: "pg", position: "br" })).body.message).toContain("dibuka jam 05.30");
    at("05:30");
    expect((await call("admin", "POST", "/attendance/check-in", { jobHour: "pg", position: "br" })).status).toBe(403);
    expect((await call("juno", "POST", "/attendance/check-in", { jobHour: "pg", position: "hb" })).status).toBe(400);
    const rs = await Promise.all([1, 2, 3].map(() => call("juno", "POST", "/attendance/check-in", { jobHour: "pg", position: "br" })));
    expect(rs.map((r) => r.status).sort()).toEqual([204, 409, 409]);
  });

  it("telat setelah 15 menit", async () => {
    at("06:15"); await masuk("juno");
    at("06:16"); await masuk("jeje");
    expect((await att("juno")).late).toBe(false);
    expect((await att("jeje")).late).toBe(true);
  });

  it("HP pribadi: dekat langsung sah, jauh atau tanpa lokasi tetap tercatat dan perlu konfirmasi", async () => {
    const go = (who: Who, location?: unknown) => ok(who, "POST", "/attendance/check-in", { jobHour: "pg", position: "br", location }, "hp");
    await go("juno", near); await go("jeje", far); await go("sena"); await go("heri", { ...near, accuracy: 900 });
    expect(await att("juno")).toMatchObject({ inCheck: "gps", needsCheck: false });
    expect(await att("jeje")).toMatchObject({ inCheck: "jauh", needsCheck: true });
    expect(await att("sena")).toMatchObject({ inCheck: "tanpa_lokasi", needsCheck: true });
    expect(await att("heri")).toMatchObject({ inCheck: "tidak_teliti", needsCheck: true });
    expect(JSON.stringify(await prisma.attendance.findMany())).not.toContain("-7.");

    const id = (await att("jeje")).id;
    expect((await call("juno", "POST", `/attendance/${id}/confirm`)).status).toBe(403);
    expect((await call("heri", "POST", `/attendance/${(await att("heri")).id}/confirm`)).status).toBe(403);
    await ok("hana", "POST", `/attendance/${id}/confirm`);
    expect(await att("jeje")).toMatchObject({ needsCheck: false, checkedBy: "hana" });
  });

  it("head pengganti hanya kalau belum ada head, walau absen bersamaan", async () => {
    await masuk("hana", "pg", "hb");
    expect((await call("sena", "POST", "/attendance/check-in", { jobHour: "pg", position: "hp" })).status).toBe(400);
    at("14:45");
    await masuk("sena", "sr", "hp"); // head pagi tidak menutup shift sore
  });
});

describe("absen keluar dan koreksi", () => {
  it("butuh PIN, menghitung jam lewat tengah malam", async () => {
    at("15:00"); await masuk("juno", "sr");
    at("+00:40");
    expect((await call("juno", "POST", "/attendance/check-out", { pin: "11112222" })).status).toBe(400);
    await ok("juno", "POST", "/attendance/check-out", { pin: PIN });
    expect((await ok("juno", "GET", "/attendance")).rows[0]).toMatchObject({ bizDate: D, clockIn: "15.00", clockOut: "00.40", minutes: 580 });
  });

  it("pagi yang lupa keluar ditutup jam 16.00, sore dibiarkan terbuka", async () => {
    await masuk("juno");
    at("15:00"); await masuk("jeje", "sr");
    at("09:00", "2026-12-18");
    const rows = (await ok("hana", "GET", "/attendance")).rows;
    expect(rows.find((r: any) => r.name === "juno")).toMatchObject({ clockOut: "16.00", autoOut: true });
    expect(rows.find((r: any) => r.name === "jeje")).toMatchObject({ clockOut: null, forgotOut: true });
    await masuk("jeje", "pg"); // hari baru tetap bisa absen
  });

  it("koreksi: wajib alasan, bukan absen sendiri, jam masuk akal, tercatat di riwayat", async () => {
    at("15:00"); await masuk("jeje", "sr"); await masuk("hana", "sr", "hb");
    at("09:00", "2026-12-18");
    const a = await att("jeje");
    const url = `/attendance/${a.id}`;
    expect((await call("juno", "PATCH", url, { clockOut: "23:50", reason: "x", version: 1 })).status).toBe(403);
    expect((await call("heri", "PATCH", url, { clockOut: "23:50", version: 1 })).status).toBe(400);
    expect((await call("heri", "PATCH", url, { clockOut: "14:00", reason: "x", version: 1 })).status).toBe(400);
    expect((await call("heri", "PATCH", url, { clockOut: "23:50", reason: "x", version: 9 })).status).toBe(409);
    expect((await call("hana", "PATCH", `/attendance/${(await att("hana")).id}`, { clockOut: "23:50", reason: "x", version: 1 })).status).toBe(403);
    await ok("heri", "PATCH", url, { clockOut: "00:20", reason: "lupa absen", version: 1 });
    expect((await ok("jeje", "GET", "/attendance")).rows[0]).toMatchObject({ minutes: 560, forgotOut: false });
    expect((await ok("admin", "GET", "/admin/activity"))[0].changes).toEqual({ "Jam keluar": ["-", "00.20"] });
  });

  it("staf hanya melihat absennya sendiri walau meminta milik orang lain", async () => {
    await masuk("juno"); await masuk("jeje");
    const r = await ok("juno", "GET", "/attendance?staffId=jeje");
    expect(r.rows.map((x: any) => x.name)).toEqual(["juno"]);
    expect(r.staff).toEqual([]);
  });

  it("batal absen hanya sebelum mengerjakan tugas", async () => {
    await masuk("juno");
    await ok("juno", "POST", "/attendance/cancel", { pin: PIN });
    await masuk("juno", "pg", "rn");
    await mulai("juno");
    expect((await call("juno", "POST", "/attendance/cancel", { pin: PIN })).status).toBe(400);
  });
});

describe("lanjut shift dan middle", () => {
  it("lanjut ke sore setelah disetujui head, dan tidak ditutup jam 16.00", async () => {
    await masuk("juno"); await masuk("hana", "pg", "hb"); await masuk("heri", "pg", "hb");
    at("14:00");
    expect((await call("juno", "POST", "/attendance/extend")).status).toBe(400);
    at("14:40");
    await ok("juno", "POST", "/attendance/extend");
    await ok("hana", "POST", "/attendance/extend");
    expect((await call("jeje", "POST", `/attendance/${(await att("juno")).id}/extend`, { ok: true })).status).toBe(403);
    expect((await call("hana", "POST", `/attendance/${(await att("hana")).id}/extend`, { ok: true })).status).toBe(403);
    await ok("heri", "POST", `/attendance/${(await att("juno")).id}/extend`, { ok: true });
    at("16:30");
    expect((await ok("juno", "GET", "/today")).duty.shifts).toEqual(["pg", "sr"]);
    expect((await att("heri")).autoOut).toBe(true);
  });

  it("yang ditolak tetap ditutup jam 16.00", async () => {
    await masuk("juno");
    at("15:50"); await ok("juno", "POST", "/attendance/extend");
    at("16:20"); await ok("admin", "POST", `/attendance/${(await att("juno")).id}/extend`, { ok: false });
    expect((await ok("juno", "GET", "/today")).duty).toBeNull();
    expect(await att("juno")).toMatchObject({ autoOut: true, clockOut: new Date(`${D}T16:00:00+07:00`) });
  });

  it("middle mendapat checklist sore mulai 14.30 tanpa absen ulang", async () => {
    at("09:00"); await masuk("juno", "m1");
    expect((await ok("juno", "GET", "/today")).boards.map((b: any) => b.shift)).toEqual(["pg"]);
    at("14:30");
    expect((await ok("juno", "GET", "/today")).boards.map((b: any) => b.shift)).toEqual(["pg", "sr"]);
  });
});

describe("checklist", () => {
  it("wajib absen, dan hanya tugas yang berlaku hari ini yang tampil", async () => {
    expect((await call("juno", "POST", "/runs", BAR)).status).toBe(403);
    await masuk("juno");
    expect((await detail("juno")).tasks.map((t: any) => t.id)).toEqual(["a", "b"]);
    expect((await call("juno", "POST", "/runs", { shift: "sr", stage: "cl", area: "bar" })).status).toBe(403);
    expect((await call("juno", "POST", "/runs", { shift: "pg", stage: "op", area: "hd" })).status).toBe(403);
    expect((await call("juno", "POST", "/runs", { shift: "pg", stage: "cl", area: "bar" })).status).toBe(404);
  });

  it("dua orang memulai dan mencentang bersamaan tanpa kehilangan data", async () => {
    await masuk("juno"); await masuk("jeje");
    const rs = await Promise.all([call("juno", "POST", "/runs", BAR), call("jeje", "POST", "/runs", BAR)]);
    expect(rs.map((r) => r.status).sort()).toEqual([204, 409]);
    const { id, ownerName } = (await detail("juno")).run;
    await Promise.all([centang("juno", id, "a"), centang("jeje", id, "b"), centang("juno", id, "a")]);
    const d = await detail("juno");
    expect(d.tasks.map((t: any) => t.tick.by)).toEqual(["juno", "jeje"]);
    expect(d.run.helpers).toEqual([ownerName === "juno" ? "jeje" : "juno"]);
  });

  it("centang susulan setelah sinyal putus memakai jam aslinya dan tidak menimpa yang lebih baru", async () => {
    await masuk("juno"); await masuk("jeje");
    const run = await mulai("juno");
    const putus = Date.parse(`${D}T06:30:00+07:00`);
    at("06:40"); await centang("jeje", run, "a", { status: "skipped", reason: "Bahan habis" });
    at("07:00");
    await centang("juno", run, "a", { status: "done", at: putus });
    await centang("juno", run, "b", { status: "done", at: putus });
    const tasks = (await detail("juno")).tasks;
    expect(tasks.find((t: any) => t.id === "a").tick).toMatchObject({ done: false, by: "jeje", at: "06.40" });
    expect(tasks.find((t: any) => t.id === "b").tick).toMatchObject({ done: true, by: "juno", at: "06.30" });
    await centang("juno", run, "b", { status: "done", at: 0, reason: "" });
    await centang("juno", run, "a", { status: "done", at: Date.parse("2027-01-01") });
    expect((await detail("juno")).tasks.find((t: any) => t.id === "a").tick).toMatchObject({ done: true, at: "07.00" });
  });

  it("kirim ditolak kalau ada yang belum diisi atau tanpa alasan, dan hanya oleh PIC", async () => {
    await masuk("juno"); await masuk("jeje");
    const run = await mulai("juno");
    await centang("juno", run, "a");
    expect((await call("juno", "POST", `/runs/${run}/submit`)).body.message).toContain("1 tugas belum");
    expect((await centang("juno", run, "b", { status: "skipped" })).status).toBe(400);
    expect((await centang("juno", run, "b", { status: "skipped", reason: "Alat rusak" })).status).toBe(204);
    expect((await centang("juno", run, "nanti")).status).toBe(404);
    expect((await call("jeje", "POST", `/runs/${run}/submit`)).status).toBe(403);
    await ok("juno", "POST", `/runs/${run}/submit`);
    expect((await detail("juno")).run).toMatchObject({ status: "submitted", late: false, done: 1, skipped: [{ title: "Tugas b", reason: "Alat rusak", by: "juno" }] });
    expect((await centang("juno", run, "a", { status: "" })).status).toBe(409);
  });

  it("tanda lebih awal dan terlambat", async () => {
    await masuk("juno");
    await mulai("juno", { ...BAR, stage: "cp" });
    expect((await detail("juno", { ...BAR, stage: "cp" })).run.early).toBe(true);
    at("07:16");
    await kirim("juno");
    expect((await detail("juno")).run).toMatchObject({ early: false, late: true });
  });

  it("setelah 16.00 checklist pagi terkunci untuk staf middle, tapi head masih bisa", async () => {
    at("09:00"); await masuk("juno", "m1"); await masuk("hana", "m1", "hb");
    at("16:00");
    expect((await call("juno", "POST", "/runs", BAR)).body.message).toContain("sudah ditutup");
    await ok("hana", "POST", "/runs", BAR);
  });

  it("tugas pribadi terpisah per orang, rutin hanya untuk head", async () => {
    await masuk("juno"); await masuk("jeje"); await masuk("hana", "pg", "hb");
    const pri = { shift: "pg", stage: "pri", area: "pri" };
    const run = await mulai("juno", pri);
    await centang("juno", run, "p1");
    expect((await detail("jeje", pri)).run).toBeNull();
    await ok("jeje", "POST", "/runs", pri);
    expect((await centang("jeje", run, "p1", { status: "" })).status).toBe(403);
    expect((await ok("juno", "GET", "/today")).boards[0].personal).toEqual({ total: 1, done: 1 });
    const ru = { shift: "pg", stage: "ru", area: "all" };
    expect((await call("juno", "POST", "/runs", ru)).status).toBe(403);
    expect((await detail("hana", ru)).tasks).toHaveLength(1);
  });

  it("run kemarin tidak bisa diubah hari ini", async () => {
    await masuk("juno");
    const run = await mulai("juno");
    at("06:00", "2026-12-18");
    await masuk("juno");
    expect((await centang("juno", run, "a")).status).toBe(400);
  });
});

describe("approval", () => {
  it("hanya head yang bertugas di shift itu atau admin", async () => {
    await masuk("juno");
    const run = await kirim("juno");
    for (const who of ["juno", "hana"] as const) expect((await call(who, "POST", `/runs/${run}/review`, { ok: true })).status).toBe(403);
    expect((await ok("hana", "GET", "/dashboard")).queue[0].canReview).toBe(false);
    expect((await call("juno", "GET", "/dashboard")).status).toBe(403);
    await masuk("hana", "pg", "hb");
    const rs = await Promise.all([call("hana", "POST", `/runs/${run}/review`, { ok: true }), call("admin", "POST", `/runs/${run}/review`, { ok: false, note: "Ulangi" })]);
    expect(rs.map((r) => r.status).sort()).toEqual([204, 409]);
  });

  it("dikembalikan wajib catatan, centang tetap ada, lalu bisa dikirim ulang", async () => {
    await masuk("juno");
    const run = await kirim("juno");
    expect((await call("admin", "POST", `/runs/${run}/review`, { ok: false })).status).toBe(400);
    await ok("admin", "POST", `/runs/${run}/review`, { ok: false, note: "Lantai masih basah" });
    const d = await detail("juno");
    expect(d.run).toMatchObject({ status: "returned", returns: 1, reviewNote: "Lantai masih basah", done: 2 });
    at("08:00");
    await ok("juno", "POST", `/runs/${run}/submit`);
    expect((await detail("juno")).run).toMatchObject({ status: "submitted", late: false });
  });

  it("head menyetujui areanya sendiri perlu konfirmasi admin", async () => {
    await masuk("hana", "pg", "hb");
    const run = await kirim("hana");
    await ok("hana", "POST", `/runs/${run}/review`, { ok: true });
    expect((await call("hana", "POST", `/runs/${run}/confirm`)).status).toBe(403);
    expect((await ok("admin", "GET", "/dashboard")).selfReviews).toHaveLength(1);
    await ok("admin", "POST", `/runs/${run}/confirm`);
    expect((await ok("admin", "GET", "/dashboard")).selfReviews).toHaveLength(0);
  });

  it("head mengambil alih area yang ditinggal pulang", async () => {
    await masuk("juno"); await masuk("jeje"); await masuk("hana", "pg", "hb");
    const run = await mulai("juno");
    await ok("juno", "POST", "/attendance/check-out", { pin: PIN });
    expect((await call("jeje", "POST", `/runs/${run}/take-over`)).status).toBe(403);
    await ok("hana", "POST", `/runs/${run}/take-over`);
    expect((await detail("hana")).run.ownerName).toBe("hana");
  });
});

describe("kelola tugas", () => {
  it("edit dan hapus tidak mengubah riwayat, versi lama ditolak, staf ditolak", async () => {
    await masuk("juno");
    const run = await mulai("juno");
    await centang("juno", run, "a");
    expect((await call("hana", "PATCH", "/admin/tasks/a", { group: "G", title: "x", version: 1 })).status).toBe(403);
    await ok("admin", "PATCH", "/admin/tasks/a", { group: "G", title: "Nama baru", hint: "", version: 1 });
    expect((await call("admin", "PATCH", "/admin/tasks/a", { group: "G", title: "Lain", version: 1 })).status).toBe(409);
    expect((await prisma.tick.findFirstOrThrow()).title).toBe("Tugas a");
    expect((await call("admin", "PUT", "/admin/tasks/b/end", { date: "2026-12-16", version: 1 })).status).toBe(400);
    await ok("admin", "PUT", "/admin/tasks/b/end", { date: D, version: 1 });
    await ok("admin", "POST", "/admin/tasks", { stage: "op", area: "bar", group: "G", title: "Besok", date: "2026-12-18" });
    expect((await detail("juno")).tasks.map((t: any) => t.title)).toEqual(["Nama baru"]);
    at("06:00", "2026-12-18");
    expect((await detail("juno")).tasks.map((t: any) => t.title)).toEqual(["Nama baru", "Tugas nanti", "Besok"]);
  });

  it("titik kedai: ketelitian kasar dan radius aneh ditolak", async () => {
    expect((await call("admin", "PUT", "/admin/location", { location: { ...near, accuracy: 500 }, radius: 100 })).status).toBe(400);
    expect((await call("admin", "PUT", "/admin/location", { location: near, radius: 5000 })).status).toBe(400);
    expect((await call("hana", "PUT", "/admin/location", { location: near, radius: 100 })).status).toBe(403);
    await ok("admin", "PUT", "/admin/location", { location: near, radius: 80 });
  });
});

describe("serah terima", () => {
  const SR = { shift: "sr", stage: "cl", area: "bar" };

  it("wajib dibaca sebelum mencentang, lengkap dengan ringkasan otomatis", async () => {
    await masuk("juno"); await masuk("hana", "pg", "hb");
    const run = await mulai("juno");
    await centang("juno", run, "a");
    await centang("juno", run, "b", { status: "skipped", reason: "Alat rusak" });
    await ok("hana", "PUT", "/handover", { shift: "pg", notes: { head: "Susu datang jam 4", alat: "Grinder bunyi" }, version: 0 });
    at("15:00"); await masuk("jeje", "sr");
    expect((await ok("jeje", "GET", "/today")).boards[0].handover).toEqual({ bizDate: D, shift: "pg", label: "Pagi" });
    expect((await call("jeje", "POST", "/runs", SR)).body.message).toContain("Baca serah terima");
    expect((await detail("jeje", SR)).handover).not.toBeNull();
    const h = await ok("jeje", "GET", "/handover?shift=sr");
    expect(h).toMatchObject({ needRead: true, isHead: false });
    expect(h.from.notes.filter((n: any) => n.value).map((n: any) => n.value)).toEqual(["Susu datang jam 4", "Grinder bunyi"]);
    expect(h.from.summary.skipped).toEqual([{ title: "Tugas b", reason: "Alat rusak", by: "juno", area: "Bar, Opening" }]);
    expect(h.from.summary.unfinished).toContainEqual({ title: "Bar, Closing pagi", left: 1, total: 1 });
    await ok("jeje", "POST", "/handover/read", { shift: "sr" });
    await ok("jeje", "POST", "/runs", SR);
  });

  it("melewati hari libur, dan yang ikut shift sebelumnya tidak perlu membaca", async () => {
    at("09:00"); await masuk("juno", "m1");
    at("14:45"); await masuk("jeje", "sr");
    expect((await ok("juno", "GET", "/today")).boards[1].handover).toBeNull();
    at("06:00", "2026-12-20"); await masuk("hana", "pg", "hb");
    expect((await ok("hana", "GET", "/today")).boards[0].handover).toMatchObject({ bizDate: D, shift: "sr" });
  });

  it("kolom head dijaga, tulisan orang lain tidak tertimpa", async () => {
    await masuk("juno"); await masuk("hana", "pg", "hb");
    await ok("hana", "PUT", "/handover", { shift: "pg", notes: { head: "Penting" }, version: 0 });
    expect((await call("juno", "PUT", "/handover", { shift: "pg", notes: {}, version: 0 })).status).toBe(409);
    await ok("juno", "PUT", "/handover", { shift: "pg", notes: { head: "diganti", stok: "Susu 2" }, version: 1 });
    expect((await prisma.handover.findFirstOrThrow()).notes).toEqual({ head: "Penting", stok: "Susu 2" });
    expect((await call("juno", "PUT", "/handover", { shift: "sr", notes: {}, version: 0 })).status).toBe(403);
  });
});

describe("kasir", () => {
  const BK = { shift: "pg", stage: "bk", area: "ksr" };
  const TK = { shift: "pg", stage: "tk", area: "ksr" };
  const supplies = async (who: Who) => Object.fromEntries((await detail(who, TK)).cashSetup.supplies.flatMap((s: any) => s.items.map((i: any) => [i.id, 0])));
  const form = { counted: 1_230_000, tunai: 750_000, edc: 100_000, qris: 200_000, purchases: [{ name: "Es batu", amount: 20_000 }], change: "ok", note: "", version: 0 };

  it("hanya penanggung jawab kasir, dan tidak sebelum waktunya kecuali head", async () => {
    await masuk("juno", "pg", "ks"); await masuk("jeje"); await masuk("hana", "pg", "hb");
    expect((await call("jeje", "POST", "/runs", BK)).body.message).toContain("juno");
    expect((await call("juno", "POST", "/runs", TK)).body.message).toContain("dibuka jam 14.30");
    await ok("hana", "POST", "/runs", TK);
    await ok("juno", "POST", "/runs", BK);
    expect((await call("juno", "POST", "/runs", { shift: "pg", stage: "op", area: "ksr" })).status).toBe(404);
  });

  it("kirim ditolak sampai isian lengkap; selisih wajib catatan", async () => {
    await masuk("juno", "pg", "ks");
    at("14:40");
    const run = await mulai("juno", TK);
    await centang("juno", run, "k2");
    expect((await call("juno", "POST", `/runs/${run}/submit`)).body.message).toContain("isian kasir");
    await ok("juno", "PUT", `/runs/${run}/cash`, { ...form, supplies: await supplies("juno"), counted: 1_210_000 });
    expect((await call("juno", "POST", `/runs/${run}/submit`)).body.message).toContain("catatan alasan selisih");
    expect((await call("juno", "PUT", `/runs/${run}/cash`, form)).status).toBe(409);
    for (const bad of [{ tunai: -1 }, { tunai: 1.5 }, { tunai: "750000" }, { purchases: [{ name: "", amount: 5 }] }, { purchases: [{ name: "x", amount: 0 }] }]) {
      expect((await call("juno", "PUT", `/runs/${run}/cash`, { ...form, ...bad, version: 1 })).status, JSON.stringify(bad)).toBe(400);
    }
    await ok("juno", "PUT", `/runs/${run}/cash`, { ...form, supplies: await supplies("juno"), version: 1 });
    await ok("juno", "POST", `/runs/${run}/submit`);
    expect((await detail("juno", TK)).run.cash).toMatchObject({ diff: 0, float: 500_000 });
    expect((await call("juno", "PUT", `/runs/${run}/cash`, { ...form, version: 2 })).status).toBe(409);
  });

  it("selisih ditinjau orang lain, dan tinjauan batal kalau angkanya berubah", async () => {
    await masuk("hana", "pg", "hb"); await masuk("juno");
    at("14:40");
    const run = await mulai("hana", TK);
    await centang("hana", run, "k2");
    const isi = { ...form, supplies: await supplies("hana"), counted: 1_210_000, note: "Kembalian kurang" };
    await ok("hana", "PUT", `/runs/${run}/cash`, isi);
    await ok("hana", "POST", `/runs/${run}/submit`);
    expect((await ok("heri", "GET", "/dashboard")).cashDiffs[0].cash.diff).toBe(-20_000);
    expect((await call("hana", "POST", `/runs/${run}/cash/review`, { diff: -20_000 })).status).toBe(403);
    expect((await call("juno", "POST", `/runs/${run}/cash/review`, { diff: -20_000 })).status).toBe(403);
    expect((await call("heri", "POST", `/runs/${run}/cash/review`, { diff: -10_000 })).status).toBe(409);
    await ok("heri", "POST", `/runs/${run}/cash/review`, { diff: -20_000, note: "Sudah dicek" });
    expect((await ok("heri", "GET", "/dashboard")).cashDiffs).toEqual([]);
    await ok("admin", "POST", `/runs/${run}/review`, { ok: false, note: "Hitung ulang" });
    await ok("hana", "PUT", `/runs/${run}/cash`, { ...isi, counted: 1_200_000, version: 1 });
    expect(await prisma.cash.findFirstOrThrow()).toMatchObject({ diff: -30_000, reviewedBy: null });
  });

  it("angka kas tidak terlihat staf yang tidak memegang kasir", async () => {
    await masuk("juno", "pg", "ks"); await masuk("jeje");
    const run = await mulai("juno", BK);
    await ok("juno", "PUT", `/runs/${run}/cash`, { counted: 500_000, change: "ok", battery: "ok", note: "", version: 0 });
    expect((await detail("juno", BK)).run.cash.counted).toBe(500_000);
    expect((await detail("jeje", BK)).run.cash).toBeNull();
    expect(JSON.stringify(await ok("jeje", "GET", "/today"))).not.toContain("500000");
    expect((await call("jeje", "GET", "/cash")).status).toBe(403);
  });
});

describe("pengaturan", () => {
  it("jam tahap mengubah batas kirim, jam yang tidak masuk akal ditolak", async () => {
    const op = (start: string, due: string) => call("admin", "PUT", "/admin/rules", { times: { op: { start, due } } });
    expect((await op("08:00", "07:00")).status).toBe(400);
    expect((await op("08:00", "16:30")).status).toBe(400);
    expect((await call("hana", "PUT", "/admin/rules", { float: 1 })).status).toBe(403);
    expect((await op("05:30", "08:00")).status).toBe(204);
    await masuk("juno");
    at("07:50"); await kirim("juno");
    expect((await detail("juno")).run.late).toBe(false);
    await ok("admin", "PUT", "/admin/rules", { float: 300_000 });
    expect(await ok("admin", "GET", "/admin/rules")).toMatchObject({ float: 300_000, times: { op: { due: 480 }, cp: { due: 930 } } });
  });

  it("hari libur tampil di layar staf", async () => {
    await ok("admin", "PUT", `/admin/days/${D}`, { closed: true, note: "Renovasi" });
    expect((await ok("juno", "GET", "/today")).dayNote).toMatchObject({ closed: true, note: "Renovasi" });
    expect((await call("admin", "PUT", "/admin/days/2026-12-16", { closed: true })).status).toBe(400);
    await ok("admin", "PUT", `/admin/days/${D}`, { closed: false, note: "" });
    expect((await ok("juno", "GET", "/today")).dayNote).toBeNull();
  });
});

describe("stok prepare", () => {
  const hitung = (who: Who, stage: string, values: object, version = 0) => call(who, "PUT", "/stock/count", { stage, values, version });

  it("hitungan closing menghasilkan daftar perlu dibuat, berkurang setelah dibuat", async () => {
    expect((await call("juno", "PUT", "/stock/count", { stage: "cp", values: {}, version: 0 })).status).toBe(403);
    await masuk("juno");
    expect((await hitung("juno", "cp", { sdk: 1 })).body.message).toContain("Cold foam");
    expect((await hitung("juno", "cp", { sdk: 1.5, foam: 0 })).status).toBe(400);
    expect((await hitung("juno", "cl", { sdk: 1, foam: 0 })).status).toBe(403);
    await ok("juno", "PUT", "/stock/count", { stage: "cp", values: { sdk: 1, foam: 0, lama: 9 }, version: 0 });
    expect((await hitung("juno", "cp", { sdk: 5, foam: 5 })).status).toBe(409);
    const s = await ok("juno", "GET", "/stock");
    expect(s.needs.map((n: any) => [n.id, n.short])).toEqual([["foam", 0], ["sdk", 2]]);
    expect((await ok("juno", "GET", "/today")).stock).toEqual({ counted: true, needs: 2 });
    at("06:30");
    await ok("juno", "POST", "/stock/prep", { itemId: "sdk", qty: 2 });
    const after = await ok("juno", "GET", "/stock");
    expect(after.needs.map((n: any) => n.id)).toEqual(["foam"]);
    expect(after.logs[0]).toMatchObject({ name: "Sandikala", qty: 2, producedOn: D, expiresOn: "2026-12-19" });
    expect(after.targets).toEqual([{ id: "sdk", name: "Sandikala", done: true, onTime: true }]);
    expect((await call("juno", "POST", "/stock/prep", { itemId: "lama", qty: 1 })).status).toBe(400);
    expect((await call("juno", "POST", "/stock/prep", { itemId: "sdk", qty: 0 })).status).toBe(400);
  });

  it("koreksi closing pagi tidak menggantikan hitungan closing malam", async () => {
    await masuk("hana", "pg", "hb");
    at("15:00"); await ok("hana", "PUT", "/stock/count", { stage: "cp", values: { sdk: 0, foam: 0 }, version: 0 });
    at("15:05"); await ok("hana", "PUT", "/stock/count", { stage: "cl", values: { sdk: 9, foam: 9 }, version: 0 });
    at("15:10"); await ok("hana", "PUT", "/stock/count", { stage: "cp", values: { sdk: 1, foam: 0 }, version: 1 });
    const s = await ok("hana", "GET", "/stock");
    expect([s.from.label, s.needs]).toEqual(["Closing malam", []]);
  });

  it("hapus catatan prepare: pencatat di hari itu, atau head", async () => {
    await masuk("juno"); await masuk("jeje");
    await ok("juno", "POST", "/stock/prep", { itemId: "sdk", qty: 1 });
    const { id } = await prisma.prepLog.findFirstOrThrow();
    expect((await call("jeje", "DELETE", `/stock/prep/${id}`)).status).toBe(403);
    await ok("juno", "DELETE", `/stock/prep/${id}`);
    expect((await ok("juno", "GET", "/stock")).logs).toEqual([]);
  });

  it("muncul di serah terima dan sebagai pengingat di closing bar", async () => {
    await masuk("juno");
    const cp = { shift: "pg", stage: "cp", area: "bar" };
    expect((await detail("juno", cp)).stockReminder).toBe(true);
    await ok("juno", "PUT", "/stock/count", { stage: "cp", values: { sdk: 0, foam: 2 }, version: 0 });
    expect((await detail("juno", cp)).stockReminder).toBe(false);
    at("15:00"); await masuk("jeje", "sr");
    expect((await ok("jeje", "GET", "/handover?shift=sr")).from.summary.stock.needs[0]).toMatchObject({ name: "Sandikala", have: 0, short: 3 });
  });
});

describe("stok supplier", () => {
  const catat = (who: Who, b: object) => call(who, "POST", "/supplies/bs/entries", b);

  it("restok, return, dan hitungan menghasilkan terjual dan tagihan; harga tersembunyi dari staf", async () => {
    expect((await catat("juno", { type: "in", quantities: { cr: 1 } })).status).toBe(403);
    await masuk("juno");
    expect((await catat("juno", { type: "count", quantities: { cr: 5 } })).status).toBe(400);
    expect((await catat("juno", { type: "in", quantities: { cr: 0 } })).status).toBe(400);
    await ok("juno", "POST", "/supplies/bs/entries", { type: "count", quantities: { cr: 5, rs: 2 } });
    at("08:00"); await ok("juno", "POST", "/supplies/bs/entries", { type: "in", quantities: { cr: 10, rs: 3 }, batch: "218" });
    at("09:00"); await ok("juno", "POST", "/supplies/bs/entries", { type: "return", quantities: { rs: 1 } });
    expect((await ok("juno", "GET", "/supplies"))[0]).toMatchObject({ total: 19, level: "ok", lastIn: D, nextIn: "2026-12-21", due: false });
    at("14:00"); await ok("juno", "POST", "/supplies/bs/entries", { type: "count", quantities: { cr: 1, rs: 4 } });
    const mine = await ok("juno", "GET", "/supplies/bs");
    expect(mine.report.lines).toEqual([{ item: "cr", name: "Croissant", in: 10, returned: 0, sold: 14 }, { item: "rs", name: "Raisin", in: 3, returned: 1, sold: 0 }]);
    expect(mine.report.bill).toBeNull();
    expect(JSON.stringify(mine)).not.toContain("15000");
    expect((await ok("hana", "GET", "/supplies/bs")).report.bill).toEqual({ total: 14 * 15_000, unpriced: [] });
    expect((await ok("admin", "GET", "/dashboard")).supplies[0]).toMatchObject({ level: "low", total: 5 });
  });

  it("susulan hanya oleh head atau admin, dan tidak di masa depan", async () => {
    await masuk("juno");
    const b = { type: "in", quantities: { cr: 4 }, date: "2026-12-15", time: "09:00" };
    expect((await catat("juno", b)).status).toBe(403);
    await ok("admin", "POST", "/supplies/bs/entries", b);
    expect((await catat("admin", { ...b, date: D, time: "23:00" })).status).toBe(400);
    const e = await prisma.supplyEntry.findFirstOrThrow();
    expect(e.bizDate).toBe("2026-12-15");
    expect((await call("juno", "DELETE", `/supply-entries/${e.id}`)).status).toBe(403);
    await ok("hana", "DELETE", `/supply-entries/${e.id}`);
  });

  it("tutup kasir yang dikirim menjadi hitungan stok, kirim ulang tidak menggandakan", async () => {
    const TK = { shift: "pg", stage: "tk", area: "ksr" };
    await masuk("juno", "pg", "ks");
    at("14:40");
    const run = await mulai("juno", TK);
    await centang("juno", run, "k2");
    const form = (cr: number, version: number) => ({ counted: 500_000, tunai: 0, edc: 0, qris: 0, purchases: [], change: "ok", note: "", supplies: { cr, rs: 1 }, version });
    await ok("juno", "PUT", `/runs/${run}/cash`, form(3, 0));
    expect(await prisma.supplyEntry.count()).toBe(0);
    await ok("juno", "POST", `/runs/${run}/submit`);
    await ok("admin", "POST", `/runs/${run}/review`, { ok: false, note: "Hitung lagi" });
    at("15:20");
    await ok("juno", "PUT", `/runs/${run}/cash`, form(2, 1));
    await ok("juno", "POST", `/runs/${run}/submit`);
    const all = await prisma.supplyEntry.findMany();
    expect(all).toHaveLength(1);
    expect(all[0]).toMatchObject({ type: "count", source: "cash", quantities: { cr: 2, rs: 1 }, at: new Date(`${D}T14:40:00+07:00`) });
    expect((await call("admin", "DELETE", `/supply-entries/${all[0].id}`)).status).toBe(400);
  });

  it("admin mengubah supplier: barang dihapus tetap dikenal di riwayat", async () => {
    await masuk("juno");
    await ok("juno", "POST", "/supplies/bs/entries", { type: "in", quantities: { cr: 1, rs: 2 } });
    const s = { name: "Buttersome", label: "Pastry", unit: "pcs", intervalDays: 4, minimum: 6, price: 10_000 };
    expect((await call("hana", "PATCH", "/admin/suppliers/bs", { ...s, items: [], version: 1 })).status).toBe(403);
    expect((await call("admin", "PATCH", "/admin/suppliers/bs", { ...s, items: [], version: 1 })).status).toBe(400);
    await ok("admin", "PATCH", "/admin/suppliers/bs", { ...s, items: [{ id: "cr", name: "Croissant", price: 16_000 }, { name: "Sourdough" }], version: 1 });
    expect((await call("admin", "PATCH", "/admin/suppliers/bs", { ...s, items: [{ name: "x" }], version: 1 })).status).toBe(409);
    const page = await ok("juno", "GET", "/supplies/bs");
    expect(page.entries[0].items).toEqual([{ name: "Croissant", n: 1 }, { name: "Raisin", n: 2 }]);
    expect(page.supplier.items.map((i: any) => i.name)).toEqual(["Croissant", "Sourdough"]);
  });

  it("admin mengubah bahan: nama kembar dan staf ditolak", async () => {
    expect((await call("hana", "POST", "/admin/stock-items", { name: "Baru" })).status).toBe(403);
    expect((await call("admin", "POST", "/admin/stock-items", { name: "sandikala" })).status).toBe(409);
    await ok("admin", "PATCH", "/admin/stock-items/foam", { name: "Cold foam", unit: "botol", minimum: 2, version: 1 });
    expect((await ok("admin", "GET", "/admin/activity"))[0].changes).toEqual({ Satuan: ["batch", "botol"], Minimum: [0, 2] });
  });
});

describe("belanja dan dompet", () => {
  const JPG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]).toString("base64");
  const belanja = (key: string, o: object = {}) => ({ key: `${key}-1234567890123456`, item: "Susu", amount: 45_000, photo: JPG, ...o });
  const saldo = async () => (await ok("admin", "GET", "/reports")).wallet.balance;

  it("saldo langsung berkurang, kembali kalau ditolak, kirim ulang tidak memotong dua kali", async () => {
    expect((await call("juno", "POST", "/purchases", belanja("a"))).status).toBe(403);
    await masuk("juno");
    expect((await call("juno", "POST", "/wallet", { type: "in", amount: 1000 })).status).toBe(403);
    await ok("hana", "POST", "/wallet", { type: "in", amount: 100_000 });
    await Promise.all([1, 2, 3].map(() => ok("juno", "POST", "/purchases", belanja("a"))));
    expect(await prisma.purchase.count()).toBe(1);
    expect(await prisma.photo.count()).toBe(1);
    expect((await ok("juno", "GET", "/reports")).wallet).toEqual({ filled: true, balance: 55_000, low: false });
    const { id } = await prisma.purchase.findFirstOrThrow();
    expect((await call("juno", "POST", `/purchases/${id}/review`, { ok: true })).status).toBe(403);
    expect((await call("hana", "POST", `/purchases/${id}/review`, { ok: false })).status).toBe(400);
    await ok("hana", "POST", `/purchases/${id}/review`, { ok: false, note: "Nota tidak terbaca" });
    expect(await saldo()).toBe(100_000);
    expect((await ok("juno", "GET", "/today")).reports).toEqual({ problems: 0, rejected: 1 });
    expect((await call("heri", "POST", `/purchases/${id}/review`, { ok: true })).status).toBe(409);
    await ok("admin", "POST", `/purchases/${id}/review`, { ok: true });
    expect(await saldo()).toBe(55_000);
    expect((await call("juno", "DELETE", `/purchases/${id}`)).status).toBe(409);
  });

  it("head tidak menilai belanjanya sendiri", async () => {
    await ok("hana", "POST", "/purchases", belanja("b"));
    const { id } = await prisma.purchase.findFirstOrThrow();
    expect((await call("hana", "POST", `/purchases/${id}/review`, { ok: true })).status).toBe(403);
    const dash = await ok("hana", "GET", "/dashboard");
    expect(dash.purchases[0]).toMatchObject({ title: "Susu", own: true, canReview: false });
    await ok("heri", "POST", `/purchases/${id}/review`, { ok: true });
    expect((await ok("hana", "GET", "/dashboard")).purchases).toEqual([]);
  });

  it("foto wajib atau alasan, dan hanya JPEG; foto hanya terbuka setelah masuk", async () => {
    await masuk("juno");
    expect((await call("juno", "POST", "/purchases", belanja("c", { photo: "" }))).body.message).toContain("foto nota");
    expect((await call("juno", "POST", "/purchases", belanja("c", { photo: Buffer.from("<svg onload=x>").toString("base64") }))).status).toBe(400);
    expect((await call("juno", "POST", "/purchases", belanja("c", { amount: 10.5 }))).status).toBe(400);
    await ok("juno", "POST", "/purchases", belanja("c", { photo: "", note: "Beli di pasar, tidak ada nota" }));
    await ok("juno", "POST", "/purchases", belanja("d"));
    const p = await prisma.purchase.findFirstOrThrow({ where: { photoId: { not: null } } });
    const res = await fetch(`${base}/photos/${p.photoId}`, { headers: { "X-Device-Token": "tablet", Authorization: "Bearer juno-tablet" } });
    expect(res.headers.get("content-type")).toBe("image/jpeg");
    expect(Buffer.from(await res.arrayBuffer()).toString("base64")).toBe(JPG);
    expect((await fetch(`${base}/photos/${p.photoId}`)).status).toBe(401);
    await ok("juno", "DELETE", `/purchases/${p.id}`);
    expect(await saldo()).toBe(-45_000);
  });
});

describe("barang rusak, kendala, waste", () => {
  const lapor = (who: Who, b: object) => call(who, "POST", "/reports", b);

  it("kendala terbuka sampai head menandainya selesai, dan ikut serah terima", async () => {
    await masuk("juno");
    expect((await lapor("juno", { type: "kd", note: " " })).status).toBe(400);
    await ok("juno", "POST", "/reports", { type: "kd", note: "AC bocor", area: "gst" });
    await ok("juno", "POST", "/reports", { type: "rs", item: "Gelas", qty: 2, area: "dpr", note: "Tersenggol" });
    const { id } = await prisma.report.findFirstOrThrow({ where: { type: "kd" } });
    expect((await call("juno", "POST", `/reports/${id}/solve`, { done: true })).status).toBe(403);
    at("15:00"); await masuk("jeje", "sr");
    const { reports } = (await ok("jeje", "GET", "/handover?shift=sr")).from.summary;
    expect(reports.items).toEqual([{ title: "Barang rusak: Gelas, 2 buah", detail: "Dapur. Tersenggol" }]);
    expect(reports.problems).toEqual([{ title: "AC bocor", detail: `Guest area, sejak ${D}` }]);
    await ok("hana", "POST", `/reports/${id}/solve`, { done: true, note: "Sudah diservis" });
    expect((await call("heri", "POST", `/reports/${id}/solve`, { done: true })).status).toBe(409);
    expect((await ok("hana", "GET", "/dashboard")).problems).toEqual([]);
    await ok("hana", "POST", `/reports/${id}/solve`, { done: false });
    expect((await ok("jeje", "GET", "/reports")).problems).toHaveLength(1);
  });

  it("waste: beans dihitung, waste prepare mengurangi stok", async () => {
    await masuk("juno");
    await ok("juno", "PUT", "/stock/count", { stage: "cp", values: { sdk: 4, foam: 2 }, version: 0 });
    at("06:10");
    expect((await lapor("juno", { type: "ws", kind: "wm", item: "Americano", qty: 1 })).status).toBe(400);
    expect((await lapor("juno", { type: "ws", kind: "toString", item: "x", qty: 1 })).status).toBe(400);
    await ok("juno", "POST", "/reports", { type: "ws", kind: "ke", item: "House blend", qty: 4 });
    await ok("juno", "POST", "/reports", { type: "ws", kind: "kf", item: "Gayo", qty: 15.5 });
    await ok("juno", "POST", "/reports", { type: "ws", kind: "wm", item: "Americano", qty: 1, reason: "tumpah" });
    await ok("juno", "POST", "/reports", { type: "ws", kind: "wp", itemId: "sdk", qty: 2, reason: "exp" });
    const p = await ok("juno", "GET", "/reports");
    expect(p.totals).toMatchObject({ beans: 96, menu: 1 });
    expect(p.suggest).toEqual({ ke: ["House blend"], kf: ["Gayo"], wm: ["Americano"] });
    expect((await ok("juno", "GET", "/stock")).needs).toMatchObject([{ id: "sdk", have: 2, short: 1 }]);
  });

  it("hapus: pencatat di hari yang sama atau head", async () => {
    await masuk("juno"); await masuk("jeje");
    await ok("juno", "POST", "/reports", { type: "rs", item: "Piring", qty: 1 });
    const { id } = await prisma.report.findFirstOrThrow();
    expect((await call("jeje", "DELETE", `/reports/${id}`)).status).toBe(403);
    at("06:00", "2026-12-18");
    expect((await call("juno", "DELETE", `/reports/${id}`)).status).toBe(403);
    await ok("hana", "DELETE", `/reports/${id}`);
    expect((await ok("juno", "GET", "/reports")).list).toEqual([]);
  });
});

describe("cek keliling, refill, istirahat", () => {
  const keliling = (who: Who, b: object) => call(who, "POST", "/rounds", b);
  const halaman = (who: Who) => ok(who, "GET", "/rounds");

  it("jadwal: sekali per area, telat ditandai, yang terlewat hanya head", async () => {
    await masuk("juno"); at("07:00"); await masuk("hana", "pg", "hb");
    at("08:59"); expect((await keliling("juno", { area: "gst", slot: 540, ok: true })).status).toBe(400);
    at("09:10"); await ok("juno", "POST", "/rounds", { area: "gst", slot: 540, ok: true });
    expect((await keliling("hana", { area: "gst", slot: 540, ok: true })).status).toBe(409);
    expect((await keliling("juno", { area: "hlm", slot: 540, ok: true })).status).toBe(400);
    expect((await keliling("juno", { area: "km", slot: 540, ok: false, issues: ["bukan daftar"] })).status).toBe(400);
    expect((await keliling("jeje", { area: "km", slot: 540, ok: true })).status).toBe(403);
    at("10:30"); expect((await keliling("juno", { area: "km", slot: 540, ok: true })).status).toBe(403);
    expect((await ok("hana", "GET", "/dashboard")).rounds.missed).toEqual(["Kamar mandi 09.00"]);
    await ok("hana", "POST", "/rounds", { area: "km", slot: 540, ok: true });
    const [jam9] = (await halaman("juno")).rounds;
    expect(jam9).toMatchObject({ done: 2, total: 2, status: "done", areas: [{ check: { late: false, by: "juno" } }, { check: { late: true, by: "hana" } }] });
  });

  it("temuan tetap terbuka sampai dibenahi dan ikut serah terima", async () => {
    await masuk("juno"); at("11:05");
    await ok("juno", "POST", "/rounds", { area: "gst", slot: 660, ok: false, issues: ["Noda meja"], note: "Meja 4" });
    expect((await ok("juno", "GET", "/today")).rounds).toMatchObject({ findings: 1, due: { time: "11.00", areas: ["Kamar mandi", "Dapur", "Halaman"] }, next: "17.00" });
    at("15:00"); await masuk("jeje", "sr");
    const { rounds } = (await ok("jeje", "GET", "/handover?shift=sr")).from.summary;
    expect(rounds.findings).toEqual([{ title: "Guest area: Noda meja, Meja 4", detail: `juno, ${D} 11.05` }]);
    expect(rounds.missed).toContain("Dapur 11.00");
    expect(rounds.missed).toContain("Bar oleh head (0 dari 2)");
    expect(rounds.unchecked).toEqual(["Bar", "Guest area", "Kamar mandi", "Dapur"]);
    const { id } = (await halaman("jeje")).findings[0];
    await ok("jeje", "POST", `/rounds/${id}/fix`);
    expect((await call("jeje", "POST", `/rounds/${id}/fix`)).status).toBe(409);
    expect((await halaman("jeje")).findings).toEqual([]);
  });

  it("cek bar khusus head, dan salah tekan membuka jadwalnya lagi", async () => {
    await masuk("juno"); at("07:00"); await masuk("hana", "pg", "hb"); at("09:00");
    expect((await keliling("juno", { area: "bar", slot: null, ok: true })).status).toBe(403);
    await ok("hana", "POST", "/rounds", { area: "bar", slot: null, ok: true });
    expect((await keliling("hana", { area: "bar", slot: null, ok: true })).status).toBe(409);
    expect((await halaman("hana")).headChecks[0]).toMatchObject({ minimum: 2, checks: [{ by: "hana" }] });
    await ok("juno", "POST", "/rounds", { area: "gst", slot: 540, ok: false, note: "Salah tekan" });
    const { id } = (await halaman("juno")).findings[0];
    at("09:01"); await masuk("jeje", "m1");
    expect((await call("jeje", "DELETE", `/rounds/${id}`)).status).toBe(403);
    await ok("juno", "DELETE", `/rounds/${id}`);
    await ok("jeje", "POST", "/rounds", { area: "gst", slot: 540, ok: true });
  });

  it("refill dicatat per shift dan bisa dibatalkan", async () => {
    await masuk("juno");
    const isi = (item: string, on = true, shift = "pg") => call("juno", "PUT", "/refill", { area: "gst", shift, item, on });
    expect((await isi("Sedotan")).status).toBe(204);
    expect((await isi("Sedotan")).status).toBe(204);
    expect((await isi("Emas")).status).toBe(400);
    expect((await isi("Sedotan", true, "sr")).status).toBe(403);
    await isi("Tissue meja"); await isi("Tissue meja", false); await isi("");
    const s = (await ok("juno", "GET", "/handover?shift=pg")).own.summary.rounds;
    expect(s.refilled).toEqual([{ title: "Guest area", detail: "Sedotan" }]);
    expect(s.unchecked).toEqual(["Bar", "Kamar mandi", "Dapur"]);
  });

  it("istirahat: bar tidak boleh kosong, sekali saja, head bisa mengizinkan", async () => {
    at("15:00"); await masuk("juno", "sr", "br"); await masuk("jeje", "sr", "br"); await masuk("heri", "sr", "rn");
    expect((await call("juno", "POST", "/rest/start")).status).toBe(400);
    at("21:00");
    const r = await Promise.all([call("juno", "POST", "/rest/start"), call("jeje", "POST", "/rest/start")]);
    expect(r.map((x) => x.status).sort()).toEqual([204, 400]); // ditekan bersamaan: satu tetap menjaga bar
    const [pergi, jaga] = r[0].status === 204 ? (["juno", "jeje"] as const) : (["jeje", "juno"] as const);
    await ok("heri", "POST", "/rest/start"); // bukan posisi bar
    at("21:01"); await ok("heri", "POST", "/rest/end"); // salah tekan, jatah kembali
    expect((await ok("heri", "GET", "/today")).rest.me).toMatchObject({ state: "none", block: "" });
    const { id } = await att(jaga);
    expect((await call(pergi, "POST", "/rest/start", { attendanceId: id })).status).toBe(403);
    await ok("heri", "POST", "/rest/start", { attendanceId: id });
    expect((await ok(jaga, "GET", "/today")).rest.me).toMatchObject({ state: "resting", allowedBy: "heri" });
    at("21:25"); await ok(pergi, "POST", "/rest/end");
    expect((await ok(pergi, "GET", "/today")).rest.me).toMatchObject({ state: "done", minutes: 25, left: -5 });
    expect((await call(pergi, "POST", "/rest/start")).status).toBe(400);
  });

  it("admin mengubah pengaturan, versi lama ditolak", async () => {
    expect((await call("hana", "GET", "/admin/rounds")).status).toBe(403);
    const c = await ok("admin", "GET", "/admin/rounds");
    const jam = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
    const areas = Object.fromEntries(Object.entries(c.areas as Record<string, { times: number[] }>).map(([k, a]) => [k, { ...a, times: a.times.map(jam) }]));
    const body = { ...c, rest: { opens: "20:30", minutes: 15 }, areas: { ...areas, hlm: { times: ["16:00", "08:00", "08:00"], perShift: 0, issues: ["Sampah", "sampah"], refill: [] } } };
    await ok("admin", "PUT", "/admin/rounds", body);
    expect((await call("admin", "PUT", "/admin/rounds", body)).status).toBe(409);
    expect((await call("admin", "PUT", "/admin/rounds", { ...body, version: 1, until: 1 })).status).toBe(400);
    expect(await ok("admin", "GET", "/admin/rounds")).toMatchObject({ version: 1, rest: { opens: 1230, minutes: 15 }, areas: { hlm: { times: [480, 960], issues: ["Sampah"] }, gst: { times: [540, 660, 1020, 1200] } } });
  });
});

describe("kalibrasi", () => {
  const R = { grind: 14, dose: 18, yield: 36, time: "27" };
  const isi = (who: Who, b: object = {}, line = "e1") => call(who, "PUT", `/coffee/${line}`, { mode: "new", version: 0, status: "p", recipe: R, ...b });
  const beans = async (who: Who, id = "e1") => (await ok(who, "GET", "/coffee")).lines.find((l: any) => l.id === id);
  beforeEach(async () => {
    await prisma.coffeeLine.createMany({ data: [{ id: "e1", name: "Nirmala", type: "esp", regular: true, order: 1 }, { id: "e2", name: "Nebula", type: "esp", order: 2 }, { id: "r_hot", name: "Filter Hot", type: "fil", order: 1 }] });
    await masuk("juno");
  });

  it("isian dijaga, dicicip rekan lain, dan resepnya bisa dipakai lagi di shift berikutnya", async () => {
    expect((await isi("jeje")).status).toBe(403);
    expect((await isi("juno", { recipe: { ...R, yield: null } })).body.message).toBe("Belum diisi: yield.");
    expect((await isi("juno", { status: "x" })).status).toBe(400);
    expect((await isi("juno", { mode: "same" })).status).toBe(400);
    const rs = await Promise.all([isi("juno"), isi("juno")]);
    expect(rs.map((r) => r.status).sort()).toEqual([204, 409]);
    expect((await call("juno", "POST", "/coffee/e1/confirm", { ok: true, version: 1 })).status).toBe(403);
    await masuk("jeje");
    expect(await beans("jeje")).toMatchObject({ state: "waiting", canTaste: true, entry: { ratio: "1 : 2", text: "grinder 14, 18 g jadi 36 g, 27 detik" } });
    expect((await call("jeje", "POST", "/coffee/e1/confirm", { ok: false, version: 1 })).status).toBe(400);
    await ok("jeje", "POST", "/coffee/e1/confirm", { ok: false, note: "Pahit", version: 1 });
    expect((await beans("juno")).state).toBe("noted");
    at("15:00"); await masuk("heri", "sr", "hb");
    expect((await ok("heri", "GET", "/handover?shift=sr")).from.summary.coffee).toMatchObject({ recipes: [{ title: "Nirmala: grinder 14, 18 g jadi 36 g, 27 detik", detail: expect.stringContaining("jeje: Pahit") }], missing: [], waiting: [] });
    await ok("heri", "POST", "/handover/read", { shift: "sr" });
    await ok("heri", "PUT", "/coffee/e1", { mode: "same", version: 0 });
    expect(await beans("heri")).toMatchObject({ state: "same", entry: { recipe: R, by: "heri" } });
  });

  it("kalibrasi ulang wajib alasan dan mengulang cicipan; RE-CALIBRATE tidak bisa dipakai lagi", async () => {
    await isi("juno"); await masuk("jeje");
    await ok("jeje", "POST", "/coffee/e1/confirm", { ok: true, version: 1 });
    expect((await isi("jeje", { version: 2, status: "r" })).body.message).toBe("Pilih alasan kalibrasi ulang.");
    await ok("jeje", "PUT", "/coffee/e1", { mode: "new", version: 2, status: "r", recipe: { ...R, grind: 13 }, reason: "rasa" });
    expect(await beans("juno")).toMatchObject({ state: "waiting", entry: { by: "jeje", recals: 1, reason: "Rasa melenceng", confirms: [] } });
    expect((await call("juno", "POST", "/coffee/e1/skip")).status).toBe(403);
    await ok("jeje", "POST", "/coffee/e1/skip");
    expect((await beans("juno")).state).toBe("skipped");
    at("15:00"); await masuk("heri", "sr", "hb");
    expect((await beans("heri")).canSame).toBe(false);
    expect((await isi("heri", { mode: "same" })).status).toBe(400);
  });

  it("pengingat lewat batas jam, tidak dipakai, dan air filter dari tuangan", async () => {
    expect((await ok("juno", "GET", "/today")).coffee.missing).toEqual([]);
    at("08:01");
    expect((await ok("juno", "GET", "/today")).coffee.missing).toEqual(["Nirmala"]);
    await isi("juno", { mode: "none" });
    expect((await ok("hana", "GET", "/dashboard")).coffee.missing).toEqual([]);
    expect((await isi("juno", { mode: "none" }, "r_hot")).status).toBe(400);
    expect((await isi("juno", { recipe: { grind: 25, dose: 15 }, pours: [{ name: "Bloom", ml: 45, at: "0.00" }, { name: "Tuang 1", ml: 180, at: "0.40" }] }, "r_hot")).status).toBe(204);
    expect((await beans("juno", "r_hot")).entry).toMatchObject({ ratio: "1 : 15", recipe: { water: 225 } });
    await ok("juno", "PUT", "/coffee/e1", { mode: "new", version: 1, status: "p", recipe: R });
    expect((await beans("juno")).entry).toMatchObject({ mode: "new", recals: 0 });
  });

  it("daftar beans: hanya head dan admin, nama kembar dan versi lama ditolak", async () => {
    const b = { name: "Kirana", regular: true, active: true, note: "", standard: {} };
    expect((await call("juno", "POST", "/coffee-lines", b)).status).toBe(403);
    await ok("hana", "POST", "/coffee-lines", b);
    expect((await call("hana", "POST", "/coffee-lines", { ...b, name: "kirana" })).status).toBe(409);
    const hot = (await ok("hana", "GET", "/coffee-lines")).find((l: any) => l.id === "r_hot");
    await ok("hana", "PATCH", "/coffee-lines/r_hot", { ...hot, standard: { grind: 25, dose: 15, water: 225, temp: 93 } });
    expect((await call("hana", "PATCH", "/coffee-lines/r_hot", hot)).status).toBe(409);
    await ok("juno", "PUT", "/coffee/r_hot", { mode: "same", version: 0 });
    expect((await beans("juno", "r_hot")).entry.recipe).toMatchObject({ grind: 25, temp: 93 });
  });
});

describe("dokumen", () => {
  it("staf membaca, head mengubah dengan alasan, riwayat tercatat", async () => {
    const body = { info: [], ingredients: [{ name: "Madu", qty: "30", unit: "ml" }], sections: [], note: "", itemId: "sdk" };
    expect((await call("juno", "POST", "/docs", { kind: "pp", title: "Sandikala", group: "", body })).status).toBe(403);
    const { id } = await ok("hana", "POST", "/docs", { kind: "pp", title: "Sandikala", group: "Prepare", body });
    expect((await call("hana", "POST", "/docs", { kind: "pp", title: "sandikala", group: "", body })).status).toBe(409);
    expect((await call("juno", "GET", "/docs?kind=toString")).status).toBe(404);
    const p = await ok("juno", "GET", "/docs?kind=pp");
    expect(p).toMatchObject({ canEdit: false, docs: [{ id, title: "Sandikala", blank: false, version: 1 }] });
    expect((await ok("juno", "GET", "/stock")).recipes).toEqual({ sdk: id });
    const next = { title: "Sandikala", group: "Prepare", version: 1, body: { ...body, ingredients: [{ name: "Madu", qty: "40", unit: "ml" }] } };
    expect((await call("hana", "PATCH", `/docs/${id}`, next)).body.message).toContain("Alasan");
    await ok("hana", "PATCH", `/docs/${id}`, { ...next, reason: "Kurang manis" });
    expect((await call("hana", "PATCH", `/docs/${id}`, { ...next, reason: "x" })).status).toBe(409);
    expect((await ok("juno", "GET", `/docs/${id}/history`))[0]).toMatchObject({ byName: "hana", reason: "Kurang manis", summary: "Madu: 30 ml menjadi 40 ml" });
    const isi = [{ title: "Langkah", items: [{ text: "Aduk", hint: "Pelan" }] }];
    await ok("hana", "PATCH", `/docs/${id}`, { ...next, version: 2, reason: "Langkah", body: { ...next.body, sections: isi } });
    await ok("hana", "PATCH", `/docs/${id}`, { ...next, version: 3, reason: "Catatan", body: { ...next.body, sections: isi, note: "Dingin" } });
    expect((await ok("juno", "GET", `/docs/${id}/history`))[0].summary).toBe("Catatan diubah");
    await ok("hana", "PATCH", `/docs/${id}`, { remove: true, version: 4, reason: "Tidak dijual" });
    expect((await ok("juno", "GET", "/docs?kind=pp")).docs).toEqual([]);
  });
});

describe("maintenance", () => {
  const item = (o = {}) => ({ kind: "mt", name: "Jual minyak", every: 7, unit: "d", firstDue: D, weekday: null, window: 0, cost: 0, vendor: "", note: "", ...o });
  it("selesai sekali per jadwal, biaya dan langganan tersembunyi dari staf, bisa dibatalkan", async () => {
    expect((await call("juno", "POST", "/maintenance", item())).status).toBe(403);
    await ok("hana", "POST", "/maintenance", item({ cost: 50_000 }));
    await ok("hana", "POST", "/maintenance", item({ kind: "lg", name: "Langganan", unit: "m", every: 1 }));
    expect((await call("hana", "POST", "/maintenance", item({ every: 0 }))).status).toBe(409);
    expect((await call("hana", "POST", "/maintenance", item({ name: "Lain", every: 0 }))).status).toBe(400);
    const p = await ok("juno", "GET", "/maintenance");
    expect(p.items).toHaveLength(1);
    expect(JSON.stringify(p)).not.toContain("50000");
    const { id } = p.items[0];
    const done = (who: Who, b: object = {}) => call(who, "POST", `/maintenance/${id}/done`, { due: D, note: "", ...b });
    expect((await done("juno")).status).toBe(403);
    await masuk("juno");
    expect((await ok("juno", "GET", "/today")).maintenance).toMatchObject({ todo: 1, names: ["Jual minyak"] });
    const rs = await Promise.all([done("juno"), done("juno")]);
    expect(rs.map((r) => r.status).sort()).toEqual([204, 409]);
    expect((await ok("juno", "GET", "/maintenance")).items[0]).toMatchObject({ due: "2026-12-24", state: "next", canFinish: false, doneToday: [{ by: "juno" }] });
    expect((await done("juno", { due: "2026-12-24" })).status).toBe(400);
    const log = (await prisma.maintenanceLog.findFirstOrThrow()).id;
    expect((await call("jeje", "DELETE", `/maintenance-logs/${log}`)).status).toBe(403);
    await ok("juno", "DELETE", `/maintenance-logs/${log}`);
    expect((await done("juno")).status).toBe(204);
  });

  it("jadwal yang diubah tidak memunculkan tunggakan baru", async () => {
    await ok("hana", "POST", "/maintenance", item());
    at("08:00", "2026-12-31");
    const [a] = (await ok("hana", "GET", "/maintenance")).items;
    expect(a).toMatchObject({ due: "2026-12-31", missed: 2 });
    await ok("hana", "PATCH", `/maintenance/${a.id}`, { ...item({ every: 2 }), version: 1 });
    expect((await ok("hana", "GET", "/maintenance")).items[0]).toMatchObject({ due: "2026-12-31", missed: 0, repeat: "Tiap 2 hari" });
    expect((await call("hana", "PATCH", `/maintenance/${a.id}`, { remove: true, version: 1 })).status).toBe(409);
  });
});

describe("event dan pengumuman", () => {
  const event = { kind: "ev", title: "Live music", date: D, start: "19:00", end: "21:00", shift: "sr", important: false, note: "Siapkan kursi" };
  const list = async (who: Who) => (await ok(who, "GET", "/events")).open as { id: string; version: number; title: string; read: boolean; readCount: number; unreadBy: string[]; phone: string; canFinish: boolean }[];

  it("dibuat head, dibaca staf, dan dibaca ulang kalau isinya berubah", async () => {
    await masuk("juno");
    expect((await call("juno", "POST", "/events", event)).status).toBe(403);
    await ok("hana", "POST", "/events", event);
    expect((await ok("juno", "GET", "/today")).events).toHaveLength(0); // untuk shift sore
    await ok("hana", "PATCH", `/events/${(await list("hana"))[0].id}`, { ...event, shift: "", version: 1 });
    const [e] = (await ok("juno", "GET", "/today")).events;
    expect(e).toMatchObject({ title: "Live music", time: "19.00 sampai 21.00", read: false, unreadBy: [] });
    await ok("juno", "POST", "/events/read", { ids: [e.id, "asal"] });
    expect((await list("juno"))[0].read).toBe(true);
    expect((await list("hana"))[0]).toMatchObject({ readCount: 2, unreadBy: ["heri", "jeje", "sena"] });
    expect((await call("hana", "PATCH", `/events/${e.id}`, { ...event, date: "2026-12-18", version: 1 })).status).toBe(409);
    await ok("hana", "PATCH", `/events/${e.id}`, { ...event, shift: "", date: "2026-12-18", version: 2 });
    expect((await list("juno"))[0].read).toBe(false);
    await ok("hana", "PATCH", `/events/${e.id}`, { remove: true, version: 3 });
    expect(await list("juno")).toHaveLength(0);
  });

  it("staf mencatat reservasi, nomor tamu tersembunyi setelah lewat", async () => {
    const rs = { kind: "rs", guest: "Bu Rini", guests: 6, phone: "+62 812 3456 7890", date: D, start: "16:00" };
    expect((await call("juno", "POST", "/events", rs)).status).toBe(403); // belum absen
    await masuk("juno");
    expect((await call("juno", "POST", "/events", { ...rs, guests: 0 })).status).toBe(400);
    expect((await call("juno", "POST", "/events", { ...rs, date: "2026-12-16" })).status).toBe(400);
    await ok("juno", "POST", "/events", rs);
    const [e] = await list("jeje");
    expect(e).toMatchObject({ title: "Reservasi Bu Rini", phone: "081234567890" });
    expect((await call("jeje", "PATCH", `/events/${e.id}`, { ...rs, version: 1 })).status).toBe(403);
    at("08:00", "2026-12-18");
    expect((await ok("jeje", "GET", "/events")).past[0].phone).toBe("");
    expect((await ok("hana", "GET", "/events")).past[0].phone).toBe("081234567890");
  });

  it("task: hanya penanggung jawabnya atau head, tetap tampil sampai selesai", async () => {
    await ok("admin", "POST", "/events", { kind: "tk", title: "Ganti galon", date: D, assigneeId: "juno" });
    await Promise.all([masuk("juno"), masuk("jeje")]);
    const [e] = await list("juno");
    expect((await call("jeje", "POST", `/events/${e.id}/done`)).status).toBe(403);
    at("08:00", "2026-12-20");
    expect((await ok("juno", "GET", "/today")).events[0]).toMatchObject({ overdue: true, canFinish: true });
    await masuk("juno");
    await ok("juno", "POST", `/events/${e.id}/done`);
    expect((await call("hana", "POST", `/events/${e.id}/done`)).status).toBe(409);
    expect((await ok("juno", "GET", "/today")).events).toHaveLength(0);
    await ok("hana", "POST", `/events/${e.id}/done`, { done: false });
    expect(await list("juno")).toHaveLength(1);
  });
});

describe("pelanggan loyal", () => {
  const c = { name: "Pak Budi", phone: "0812 3456 7890", birthday: "12-20", favorite: "Es kopi susu", allergy: "Kacang", source: "ig", consent: true };
  it("butuh persetujuan, nomor disamarkan untuk staf, kembar ditolak, dan dihapus sampai kosong", async () => {
    expect((await call("juno", "GET", "/customers")).status).toBe(403);
    await masuk("juno");
    expect((await call("juno", "POST", "/customers", { ...c, consent: false })).status).toBe(400);
    expect((await call("juno", "POST", "/customers", { ...c, birthday: "02-31" })).status).toBe(400);
    await ok("juno", "POST", "/customers", c);
    expect((await call("juno", "POST", "/customers", { ...c, name: "Lain", phone: "+6281234567890" })).status).toBe(409);
    const [x] = (await ok("juno", "GET", "/customers")).list;
    expect(x).toMatchObject({ phone: "0812xxxx890", birthdayIn: 3, sourceLabel: "Instagram" });
    await ok("juno", "PATCH", `/customers/${x.id}`, { ...c, phone: "", favorite: "Latte", version: 1 }); // nomor tidak diketik ulang
    expect((await ok("hana", "GET", "/customers")).list[0]).toMatchObject({ phone: "081234567890", favorite: "Latte" });
    expect((await call("juno", "DELETE", `/customers/${x.id}`)).status).toBe(403);
    await ok("hana", "DELETE", `/customers/${x.id}`);
    expect(await prisma.customer.findFirst()).toMatchObject({ name: "", phone: "", allergy: "", cancelled: true });
    expect(JSON.stringify(await prisma.activityLog.findMany({ where: { entity: "customers" } }))).not.toMatch(/Budi|0812|Kacang/);
  });
});

describe("raport dan rekap siklus", () => {
  it("nilai checklist memakai shift yang dijalani, dan area yang belum jatuh tempo tidak dihitung", async () => {
    await masuk("juno");
    expect((await ok("hana", "GET", "/raport")).shop).toMatchObject({ total: 0, percent: null });
    const r = { id: await mulai("juno") };
    await ok("juno", "PUT", `/runs/${r.id}/ticks/a`, { status: "done" });
    await ok("juno", "PUT", `/runs/${r.id}/ticks/b`, { status: "skipped", reason: "Alat rusak" });
    await ok("juno", "POST", `/runs/${r.id}/submit`);
    expect((await ok("hana", "GET", "/raport")).shop).toMatchObject({ done: 1, total: 2, percent: 50, unsent: 0 });
    at("10:00"); // opening head dan buka kasir lewat batas
    const { shop } = await ok("hana", "GET", "/raport?period=w");
    expect(shop).toMatchObject({ done: 1, total: 4, percent: 25, unsent: 2, before: null });
    expect(shop.team).toEqual([expect.objectContaining({ id: "juno", days: 1, ticks: 1, areas: 1 })]);
    expect(shop.cards.map((x: { title: string }) => x.title)).toContain("Keliling");
    at("10:00", "2026-12-18");
    // Kemarin hanya shift pagi yang dijalani, jadi closing sore tidak mengurangi nilai.
    const day = await ok("hana", "GET", `/raport?period=d&date=${D}`);
    expect(day).toMatchObject({ from: D, next: "2026-12-18" });
    expect(day.shop.total).toBe(6);
    expect(day.shop.unsentList).toContain("Tutup kasir (pagi)");
  });

  it("staf hanya melihat raportnya sendiri", async () => {
    await Promise.all([masuk("juno"), masuk("jeje")]);
    const mine = await ok("juno", "GET", "/raport?period=m&staffId=jeje");
    expect(mine).toMatchObject({ shop: null, person: { id: "juno" }, people: [], own: { days: 1 } });
    expect((await ok("hana", "GET", "/raport?period=m&staffId=jeje")).person).toEqual({ id: "jeje", name: "jeje" });
  });

  it("siklus 29 sampai 28", async () => {
    const add = (date: string, hours: number) => prisma.attendance.create({ data: { staffId: "juno", bizDate: date, jobHour: "pg", position: "br", clockIn: new Date(`${date}T06:00:00+07:00`), clockOut: new Date(Date.parse(`${date}T06:00:00+07:00`) + hours * 3600_000), inCheck: "kedai" } });
    await Promise.all([add("2026-11-28", 1), add("2026-11-29", 8), add("2026-12-10", 7)]);
    const r = await ok("juno", "GET", "/attendance?cycle=1");
    expect(r).toMatchObject({ month: "2026-12", from: "2026-11-29", to: "2026-12-28", last: "2026-12", summary: [{ days: 2, minutes: 900 }] });
    expect((await ok("juno", "GET", "/attendance")).summary[0].days).toBe(1);
  });
});

describe("belajar kopi dan Ngulik", () => {
  const doc = (kind: string, title: string, group: string, isi = "Isi " + title) => prisma.doc.create({ data: { id: title, kind, title, group, body: { info: [], ingredients: [], sections: [{ title: "", items: [{ text: isi, hint: "" }] }], note: "" } } });

  it("materi lanjutan terkunci di server sampai dibuka head", async () => {
    await doc("learn", "Dasar", "Level 1: dasar"); await doc("learn", "Brix", "Level 3: lanjutan", "Rahasia");
    const seen = async () => (await ok("juno", "GET", "/docs?kind=learn"));
    const before = await seen();
    expect(before.learners).toEqual([]);
    expect(before.docs.find((d: { id: string }) => d.id === "Brix")).toMatchObject({ locked: true, blank: false });
    expect(JSON.stringify(before)).not.toContain("Rahasia");
    expect((await call("juno", "GET", "/docs/Brix/history")).status).toBe(403);
    expect((await call("juno", "PUT", "/learners/juno", { open: true })).status).toBe(403);
    await ok("hana", "PUT", "/learners/juno", { open: true });
    expect(JSON.stringify(await seen())).toContain("Rahasia");
    expect((await ok("hana", "GET", "/docs?kind=learn")).learners).toContainEqual({ id: "juno", name: "juno", learnAll: true });
    expect((await ok("juno", "GET", "/today")).learn).toEqual({ id: "Dasar", title: "Dasar", text: "Isi Dasar" });
  });

  it("catatan tersembunyi hanya terbaca penulis dan head, dan hanya mereka yang menghapus", async () => {
    await doc("bean", "Kawi", ""); await doc("sop", "Bar", "");
    expect((await call("juno", "POST", "/docs/Bar/notes", { kind: "cp", text: "x" })).status).toBe(404);
    expect((await call("juno", "POST", "/docs/Kawi/notes", { kind: "cp", text: " " })).status).toBe(400);
    await ok("juno", "POST", "/docs/Kawi/notes", { kind: "cp", text: "Manis gula merah" });
    await ok("juno", "POST", "/docs/Kawi/notes", { kind: "id", text: "Coba jadi signature", hidden: true });
    const list = async (w: Who) => (await ok(w, "GET", "/docs/Kawi/notes")).notes as { id: string; text: string; canDelete: boolean }[];
    expect((await list("jeje")).map((n) => [n.text, n.canDelete])).toEqual([["Manis gula merah", false]]);
    const all = await list("hana");
    expect(all).toHaveLength(2);
    expect(await list("juno")).toHaveLength(2);
    const id = (t: string) => all.find((n) => n.text.startsWith(t))!.id;
    expect((await call("jeje", "DELETE", "/bean-notes/" + id("Manis"))).status).toBe(403);
    expect((await call("jeje", "DELETE", "/bean-notes/" + id("Coba"))).status).toBe(404);
    await ok("juno", "DELETE", "/bean-notes/" + id("Manis"));
    await ok("hana", "DELETE", "/bean-notes/" + id("Coba"));
    expect(await list("hana")).toEqual([]);
  });
});

describe("pola kerja", () => {
  it("hanya yang sering, dan hanya terlihat head", async () => {
    for (const d of ["2026-12-11", "2026-12-14", "2026-12-16"]) {
      await prisma.attendance.create({ data: { staffId: "juno", bizDate: d, jobHour: "pg", position: "br", inCheck: "kedai", late: true, autoOut: d === "2026-12-16", clockIn: new Date(d + "T06:30:00+07:00"), clockOut: new Date(d + "T15:00:00+07:00") } });
    }
    expect((await ok("hana", "GET", "/raport?period=d&staffId=juno")).own.patterns).toEqual([{ title: "Telat masuk", dates: ["2026-12-11", "2026-12-14", "2026-12-16"] }]);
    expect((await ok("juno", "GET", "/raport?period=d")).own.patterns).toBeNull();
  });
});

describe("unduh Excel", () => {
  /** Membaca berkas .xlsx kembali: { nama lembar: baris[] }. Tanggal kembali sebagai YYYY-MM-DD. */
  function baca(b: Buffer) {
    const files: Record<string, string> = {};
    for (let i = 0; b.readUInt32LE(i) === 0x04034b50; ) {
      const [size, name] = [b.readUInt32LE(i + 18), b.readUInt16LE(i + 26)];
      files[b.toString("utf8", i + 30, i + 30 + name)] = inflateRawSync(b.subarray(i + 30 + name, i + 30 + name + size)).toString();
      i += 30 + name + size;
    }
    const plain = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&amp;/g, "&");
    const names = [...files["xl/workbook.xml"].matchAll(/<sheet name="([^"]+)"/g)].map((m) => m[1]);
    return Object.fromEntries(names.map((n, i) => [n, [...files[`xl/worksheets/sheet${i + 1}.xml`].matchAll(/<row .*?<\/row>/gs)].map(([row]) => {
      const cells: Record<string, unknown> = {};
      for (const [, col, style, text, num] of row.matchAll(/<c r="([A-Z]+)\d+" s="(\d)"(?: t="inlineStr"><is><t[^>]*>(.*?)<\/t><\/is>|>(?:<f>.*?<\/f>)?<v>(.*?)<\/v>)<\/c>/gs))
        cells[col] = text !== undefined ? plain(text) : style === "3" ? new Date((Number(num) - 25_569) * 86_400_000).toISOString().slice(0, 10) : Number(num);
      return cells;
    })])) as Record<string, Record<string, unknown>[]>;
  }
  async function unduh(who: Who, path: string) {
    const res = await fetch(`${base}/exports/${path}`, { headers: { "X-Device-Token": "tablet", Authorization: `Bearer ${who}-tablet` } });
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toContain("no-store");
    return baca(Buffer.from(await res.arrayBuffer()));
  }

  it("hanya level head dan admin, bulan dan rentang dijaga, dan tercatat di riwayat", async () => {
    await masuk("sena", "pg", "hp"); // head pengganti boleh melihat, tidak mengunduh
    await ok("sena", "GET", "/cash");
    for (const p of ["attendance?month=2026-12", "cash?month=2026-12", "purchases?month=2026-12", "waste?month=2026-12", `supplies/bs?from=${D}&to=${D}`])
      for (const who of ["juno", "sena"] as const) expect((await call(who, "GET", `/exports/${p}`)).status, p).toBe(403);
    for (const p of ["attendance", "cash", "cash?month=2026-13", "purchases?month=x", `supplies/bs?from=${D}&to=2026-12-16`, `supplies/bs?from=${D}&to=2026-12-18`, `supplies/bs?from=2025-12-16&to=${D}`])
      expect((await call("hana", "GET", `/exports/${p}`)).status, p).toBe(400);
    expect((await call("hana", "GET", `/exports/supplies/x?from=${D}&to=${D}`)).status).toBe(404);
    expect(await prisma.activityLog.count({ where: { action: "export" } })).toBe(0);
    expect((await unduh("hana", "cash?month=2026-12"))["Tutup kasir"]).toHaveLength(1);
    expect(await prisma.activityLog.findMany({ where: { action: "export" } })).toMatchObject([{ actorName: "hana", entity: "cash", summary: "Mengunduh Excel laporan kasir 2026-12" }]);
  });

  it("absensi: rekap dan rincian sama dengan layar, per siklus dan per orang", async () => {
    const a = (staffId: string, bizDate: string, out: string | null, o: object = {}) => ({ staffId, bizDate, jobHour: "pg", position: "br", inCheck: "kedai", clockIn: new Date(`${bizDate}T06:00:00+07:00`), clockOut: out && new Date(`${bizDate}T${out}:00+07:00`), ...o });
    await prisma.attendance.createMany({ data: [
      a("juno", "2026-11-29", "14:00"), a("juno", "2026-12-15", "14:30", { late: true, fixNote: "Lupa absen" }), a("jeje", "2026-12-16", null, { jobHour: "sr", needsCheck: true }), a("jeje", "2026-12-16", "15:00", { cancelled: true }),
    ] });
    const x = await unduh("admin", "attendance?month=2026-12");
    expect(x.Rekap).toHaveLength(4);
    expect(x.Rekap[1]).toEqual({ A: "2026-12-01", B: "2026-12-31", C: "jeje", D: 1, E: 0, F: 0, G: 0, H: 1, I: 1 });
    expect(x.Rekap[2]).toEqual({ A: "2026-12-01", B: "2026-12-31", C: "juno", D: 1, E: 8.5, F: 510, G: 1, H: 0, I: 0 });
    expect(x.Rincian[1]).toMatchObject({ A: "2026-12-15", B: "juno", E: "06.00", F: "14.30", G: 8.5, H: 510, I: "Ya", L: "Lupa absen" });
    expect(x.Rincian[2]).toMatchObject({ B: "jeje", J: "Lupa absen keluar", K: "Belum dikonfirmasi" });
    const one = await unduh("hana", "attendance?month=2026-12&cycle=1&staffId=juno");
    expect(one.Rekap.slice(1).map((r) => [r.A, r.B, r.C, r.F])).toEqual([["2026-11-29", "2026-12-28", "juno", 990], ["Total", undefined, undefined, 990]]);
    expect(await prisma.activityLog.findFirst({ where: { action: "export", actorName: "hana" } })).toMatchObject({ summary: "Mengunduh Excel absensi 2026-11-29 sampai 2026-12-28 (juno)" });
  });

  it("kasir: angka, setoran, pembelian laci, dan total; yang belum dikirim tidak ikut", async () => {
    const run = (id: string, bizDate: string, status: "approved" | "working", cash: object) => prisma.run.create({
      data: { id, bizDate, shift: "pg", stage: "tk", area: "ksr", ownerId: "juno", ownerName: "juno", status, startedAt: new Date(), cash: { create: { float: 500_000, ...cash } } },
    });
    await run("x1", D, "approved", { counted: 1_210_000, tunai: 750_000, edc: 100_000, qris: 200_000, diff: -20_000, note: '=1+1 <b> & "es"\u0001', purchases: [{ name: "Es batu", amount: 20_000 }] });
    await run("x2", "2026-12-16", "approved", { counted: 600_000, tunai: 100_000, edc: 0, qris: 50_000, diff: 0 });
    await run("x3", "2026-12-15", "working", { counted: 1 });
    await run("x4", "2026-11-30", "approved", { counted: 1 });
    const x = await unduh("admin", "cash?month=2026-12");
    const [, first, second, sum] = x["Tutup kasir"];
    expect(x["Tutup kasir"]).toHaveLength(4);
    expect(first).toMatchObject({ A: "2026-12-16", M: 100_000, N: 0 });
    expect(second).toMatchObject({ A: D, B: "Pagi", C: "juno", D: "Disetujui", E: 500_000, F: 1_210_000, G: 750_000, H: 100_000, I: 200_000, L: 20_000, M: 710_000, N: -20_000, O: '=1+1 <b> & "es"' });
    expect(sum).toMatchObject({ A: "Total", G: 850_000, H: 100_000, I: 250_000, L: 20_000, M: 810_000, N: -20_000 });
    expect(x["Pembelian laci"][1]).toEqual({ A: D, B: "Pagi", C: "juno", D: "Es batu", E: 20_000 });
  });

  it("belanja: yang ditolak tidak memotong, saldo awal terbawa, dan saldo akhir sama dengan layar", async () => {
    const who = { staffId: "juno", staffName: "juno" };
    const beli = (key: string, bizDate: string, amount: number, status: "approved" | "rejected" | "waiting", cancelled = false) => ({ key, bizDate, shift: "pg", at: new Date(`${bizDate}T08:05:00+07:00`), item: key, amount, status, cancelled, ...who });
    await prisma.walletEntry.createMany({ data: [{ bizDate: "2026-11-30", at: new Date("2026-11-30T03:00:00Z"), amount: 300_000, ...who }, { bizDate: D, at: new Date(), amount: 100_000, ...who }, { bizDate: D, at: new Date(), amount: -30_000, ...who }] });
    await prisma.purchase.createMany({ data: [beli("Lama", "2026-11-30", 50_000, "approved"), beli("Susu", D, 45_000, "waiting"), beli("Gula", D, 10_000, "rejected"), beli("Hapus", D, 9_000, "waiting", true)] });
    const x = await unduh("hana", "purchases?month=2026-12");
    expect(x.Belanja).toHaveLength(4);
    expect(x.Belanja.slice(1, 3).map((r) => [r.B, r.D, r.E, r.F, r.G])).toEqual(expect.arrayContaining([["08.05", "Susu", 45_000, 45_000, "Menunggu"], ["08.05", "Gula", 10_000, 0, "Ditolak"]]));
    expect(x.Belanja[3].F).toBe(45_000);
    expect(x["Ringkasan dompet"].slice(1).map((r) => r.B)).toEqual([250_000, 100_000, -30_000, -45_000, 275_000]);
    expect((await ok("hana", "GET", "/reports")).wallet.balance).toBe(275_000);
  });

  it("waste dan barang rusak terpisah, beans dihitung, yang dihapus tidak ikut", async () => {
    const r = { bizDate: D, shift: "pg", at: new Date(), staffId: "juno", staffName: "juno" };
    await prisma.report.createMany({ data: [
      { ...r, type: "ws", kind: "ke", item: "Gayo", qty: 3, unit: "shot", reason: "kal" }, { ...r, type: "ws", kind: "wm", item: "Latte", qty: 2, unit: "pcs", reason: "tumpah" },
      { ...r, type: "rs", item: "Gelas", qty: 4, unit: "buah", area: "bar" }, { ...r, type: "kd", note: "AC bocor" }, { ...r, type: "rs", item: "Piring", qty: 1, cancelled: true },
    ] });
    const x = await unduh("hana", "waste?month=2026-12");
    expect(x.Waste.slice(1).map((c) => [c.E, c.F, c.H, c.I])).toEqual(expect.arrayContaining([["Gayo", 3, 60, "Kalibrasi"], ["Latte", 2, undefined, "Tumpah"]]));
    expect(x["Barang rusak"].map((c) => c.E)).toEqual(["Jumlah", 4, 4]);
    expect(x["Barang rusak"][1]).toMatchObject({ D: "Gelas", F: "Bar" });
  });

  it("supplier: terjual dan tagihan sama dengan layar", async () => {
    const e = (type: string, time: string, quantities: object) => ({ supplierId: "bs", type, bizDate: D, at: new Date(`${D}T${time}:00+07:00`), quantities, staffId: "juno", staffName: "juno", source: "manual" });
    at("15:00");
    await prisma.supplyEntry.createMany({ data: [e("count", "06:00", { cr: 5, rs: 2 }), e("in", "08:00", { cr: 10, rs: 3 }), e("return", "09:00", { rs: 1 }), e("count", "14:00", { cr: 1, rs: 5 })] });
    const x = await unduh("hana", `supplies/bs?from=${D}&to=${D}`);
    const { report } = await ok("hana", "GET", `/supplies/bs?from=${D}&to=${D}`);
    expect(x["Terjual dan tagihan"][1]).toEqual({ A: D, B: D, C: "Buttersome", D: "Croissant", E: 10, G: 14, F: 0, H: 15_000, I: 210_000 });
    expect(x["Terjual dan tagihan"].at(-1)).toMatchObject({ A: "Total", I: report.bill.total });
    expect(x["Hitungan tidak cocok"][1]).toMatchObject({ B: "Raisin", C: 1 });
    expect(x.Riwayat).toHaveLength(8);
  });
});

describe("cadangan data", () => {
  const unduh = (who: Who) => fetch(base + "/admin/backup", { headers: { "X-Device-Token": "tablet", Authorization: `Bearer ${who}-tablet` } });

  it("khusus admin, tanpa PIN dan kode kedai, dan bisa dipulihkan utuh", async () => {
    await masuk("juno"); await kirim("juno");
    await prisma.setting.create({ data: { key: "shopCodeHash", value: "scrypt$rahasia" } });
    const photo = await prisma.photo.create({ data: { data: Buffer.from("foto"), staffId: "juno" } });
    await prisma.purchase.create({ data: { key: "k1", bizDate: D, shift: "pg", at: new Date(), item: "Gula", amount: 5000, photoId: photo.id, staffId: "juno", staffName: "juno" } });
    expect((await unduh("hana")).status).toBe(403);
    const file = Buffer.from(await (await unduh("admin")).arrayBuffer());
    const raw = gunzipSync(file).toString();
    for (const secret of ["scrypt$", "pinHash", "shopCodeHash", photo.id]) expect(raw).not.toContain(secret);
    expect((await prisma.activityLog.findFirstOrThrow({ where: { entity: "backup" } })).actorId).toBe("admin");

    const b = readBackup(file);
    await expect(restoreBackup(b)).rejects.toThrow("database kosong");
    const tables = await prisma.$queryRaw<{ t: string }[]>`SELECT tablename t FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
    await prisma.$executeRawUnsafe(`TRUNCATE ${tables.map((x) => `"${x.t}"`).join(", ")} CASCADE`);
    const { pins } = await restoreBackup(b);
    expect(pins.map((p) => p.name)).toEqual(["admin"]);

    // Cadangan dari database hasil pemulihan harus sama dengan aslinya.
    const strip = (x: typeof b) => ({ ...x.tables, ActivityLog: x.tables.ActivityLog.length, Staff: x.tables.Staff.map(({ mustChangePin, updatedAt, ...s }) => s), Setting: x.tables.Setting.map((s) => s.value) });
    const { makeBackup } = await import("../src/services/backupService");
    const again = strip(readBackup(await makeBackup({ id: null, name: "tes" })));
    expect(again).toEqual({ ...strip(b), ActivityLog: b.tables.ActivityLog.length + 1 });
    expect((await prisma.staff.findUniqueOrThrow({ where: { id: "juno" } })).mustChangePin).toBe(true);
  });

  const hapus = (who: Who, phrase = "HAPUS SEMUA", pin = PIN) => call(who, "POST", "/admin/reset", { phrase, pin });

  it("hapus semua: ditolak tanpa hak, kalimat, cadangan baru, atau PIN", async () => {
    expect((await hapus("hana")).status).toBe(403);
    expect((await hapus("admin")).body.message).toContain("Unduh cadangan dulu");
    await unduh("admin");
    expect((await hapus("admin", "hapus")).status).toBe(400);
    expect((await hapus("admin", "HAPUS SEMUA", "13571357")).body.message).toBe("PIN salah.");
    // createdAt diisi jam asli, bukan jam tiruan, jadi dimundurkan langsung.
    await prisma.activityLog.updateMany({ where: { entity: "backup" }, data: { createdAt: new Date(Date.now() - 31 * 60_000) } });
    expect((await hapus("admin")).body.message).toContain("Unduh cadangan dulu");
    expect(await prisma.staff.count()).toBe(PEOPLE.length);
    expect(await prisma.task.count()).toBeGreaterThan(0);
  });

  it("hapus semua: hanya admin itu, perangkat, sesi, dan satu riwayat yang tersisa", async () => {
    await masuk("juno"); await kirim("juno");
    const photo = await prisma.photo.create({ data: { data: Buffer.from("foto"), staffId: "juno" } });
    await prisma.purchase.create({ data: { key: "k1", bizDate: D, shift: "pg", at: new Date(), item: "Gula", amount: 5000, photoId: photo.id, staffId: "juno", staffName: "juno" } });
    await prisma.staff.create({ data: { id: "admin2", name: "admin2", level: "admin", pinHash } });
    await unduh("admin");
    expect((await hapus("admin")).status).toBe(204);
    const tables = await prisma.$queryRaw<{ t: string }[]>`SELECT tablename t FROM pg_tables WHERE schemaname = 'public' AND tablename <> '_prisma_migrations'`;
    const left: Record<string, number> = {};
    for (const { t } of tables) {
      const [{ n }] = await prisma.$queryRawUnsafe<{ n: number }[]>(`SELECT count(*)::int n FROM "${t}"`);
      if (n) left[t] = n;
    }
    expect(left).toEqual({ staff: 1, devices: 1, sessions: 1, activity_logs: 1 });
    expect(await prisma.activityLog.findFirstOrThrow()).toMatchObject({ actorId: "admin", summary: "Menghapus semua data" });
    expect((await ok("admin", "GET", "/auth/me")).name).toBe("admin");
    expect((await call("juno", "GET", "/auth/me")).status).toBe(401);
  });

  it("hapus semua: dua admin bersamaan tetap menyisakan satu", async () => {
    await prisma.staff.update({ where: { id: "hana" }, data: { level: "admin" } });
    await unduh("admin"); await unduh("hana");
    const codes = (await Promise.all([hapus("admin"), hapus("hana")])).map((r) => r.status);
    expect(codes.filter((c) => c === 204)).toHaveLength(1);
    expect(await prisma.staff.count()).toBe(1);
  });

  const pulih = async (who: Who, file: Buffer, pin = PIN) => {
    const res = await fetch(base + "/admin/restore", { method: "POST", headers: { "Content-Type": "application/gzip", "X-Pin": pin, "X-Device-Token": "tablet", Authorization: `Bearer ${who}-tablet` }, body: file });
    return { status: res.status, body: (await res.json()) as { message?: string; staff?: number } };
  };
  const isi = async (who: Who) => Buffer.from(await (await unduh(who)).arrayBuffer());

  const hapusCatatan = (who: Who, phrase = "HAPUS CATATAN", pin = PIN) => call(who, "POST", "/admin/reset-records", { phrase, pin });

  it("hapus catatan: setiap tabel jelas dihapus atau disimpan", () => {
    expect([...RECORD_TABLES, ...KEPT_TABLES].sort()).toEqual(Prisma.dmmf.datamodel.models.map((m) => m.name).sort());
  });

  it("hapus catatan: pengamannya sama, dan kalimat hapus semua tidak berlaku", async () => {
    await masuk("juno");
    expect((await hapusCatatan("hana")).status).toBe(403);
    expect((await hapusCatatan("admin")).body.message).toContain("Unduh cadangan dulu");
    await unduh("admin");
    expect((await hapusCatatan("admin", "HAPUS SEMUA")).status).toBe(400);
    expect((await hapus("admin", "HAPUS CATATAN")).status).toBe(400);
    expect((await hapusCatatan("admin", "HAPUS CATATAN", "13571357")).body.message).toBe("PIN salah.");
    expect(await prisma.attendance.count()).toBe(1);
  });

  it("hapus catatan: catatan habis, yang lain utuh, jadwal selesai tidak ditagih lagi", async () => {
    await masuk("juno"); await kirim("juno");
    const who = { staffId: "juno", staffName: "juno" };
    const now = new Date();
    const photo = await prisma.photo.create({ data: { data: Buffer.from("foto"), staffId: "juno" } });
    await prisma.purchase.create({ data: { key: "k1", bizDate: D, shift: "pg", at: now, item: "Gula", amount: 5000, photoId: photo.id, ...who } });
    await prisma.walletEntry.create({ data: { bizDate: D, at: now, amount: 1000, ...who } });
    await prisma.supplyEntry.create({ data: { supplierId: "bs", type: "in", bizDate: D, at: now, quantities: { cr: 3 }, source: "manual", ...who } });
    await prisma.event.create({ data: { kind: "an", title: "Info", date: D, createdAt: now, ...who, reads: { create: { staffId: "juno", at: now } } } });
    await prisma.customer.create({ data: { name: "Tamu", phone: "0812", consentAt: now, bizDate: D, ...who } });
    await prisma.dayNote.create({ data: { date: "2026-12-25", closed: true } });
    await prisma.doc.create({ data: { id: "dok", kind: "sop", title: "SOP", body: {}, notes: { create: { kind: "cp", text: "Manis", at: now, ...who } } } });
    await prisma.coffeeLine.create({ data: { id: "biji", name: "Biji", type: "esp", calibrations: { create: { bizDate: D, shift: "pg", mode: "new", at: now, ...who } } } });
    const jadwal = (id: string, every: number, firstDue: string, due?: string) =>
      prisma.maintenance.create({ data: { id, kind: "mt", name: id, every, unit: every ? "d" : "", firstDue, since: firstDue, ...(due ? { logs: { create: { due, date: D, at: now, ...who } } } : {}) } });
    await jadwal("rutin", 7, "2026-12-03", D); await jadwal("sekali", 0, "2026-12-10", "2026-12-10"); await jadwal("telat", 30, "2026-12-01");
    const due = async () => ((await ok("admin", "GET", "/maintenance")).items as { id: string; due: string | null; state: string }[]).filter((i) => i.due).map((i) => [i.id, i.due, i.state]);
    const dueBefore = await due();
    expect(dueBefore).toEqual([["telat", "2026-12-01", "late"], ["rutin", "2026-12-24", "next"]]);

    const count = async () => Object.fromEntries(await Promise.all(Prisma.dmmf.datamodel.models.map(async (m) => [m.name, await (prisma as unknown as Record<string, { count(): Promise<number> }>)[m.name[0].toLowerCase() + m.name.slice(1)].count()] as const)));
    await unduh("admin");
    const before = await count();
    expect((await hapusCatatan("admin")).status).toBe(204);
    const after = await count();
    for (const t of RECORD_TABLES) expect(after[t], t).toBe(0);
    for (const t of KEPT_TABLES) expect(after[t], t).toBe(before[t] + (t === "ActivityLog" ? 1 : 0));
    expect(await due()).toEqual(dueBefore);
    await masuk("juno"); // sesi dan akun staf tetap berlaku
  });

  it("pulihkan dari website: unduh, hapus, lalu kembali utuh", async () => {
    await masuk("juno"); await kirim("juno");
    const file = await isi("admin");
    const before = readBackup(file).tables;
    expect((await pulih("hana", file)).status).toBe(403);
    expect((await pulih("admin", file)).status).toBe(409); // masih ada isinya
    expect((await hapus("admin")).status).toBe(204);
    expect((await pulih("admin", file, "13571357")).body.message).toBe("PIN salah.");
    expect(await pulih("admin", file)).toMatchObject({ status: 200, body: { staff: PEOPLE.length - 1 } });
    expect((await ok("admin", "GET", "/auth/me")).mustChangePin).toBe(false);

    const after = readBackup(await isi("admin")).tables;
    const byKey = (rows: unknown[]) => rows.map((r) => JSON.stringify(r)).sort();
    for (const t of Object.keys(before)) if (t !== "Staff" && t !== "ActivityLog") expect(byKey(after[t]), t).toEqual(byKey(before[t]));
    const strip = (rows: typeof before.Staff) => byKey(rows.map(({ mustChangePin, updatedAt, ...s }) => s));
    expect(strip(after.Staff)).toEqual(strip(before.Staff));
    expect(byKey(after.ActivityLog)).toEqual(expect.arrayContaining(byKey(before.ActivityLog)));
    expect((await call("juno", "POST", "/auth/login", { staffId: "juno", pin: PIN })).status).toBe(401);
    expect((await pulih("admin", file)).status).toBe(409); // tidak bisa dua kali
  });

  it("pulihkan dari website: berkas rusak ditolak tanpa mengubah apa pun", async () => {
    const b = readBackup(await isi("admin"));
    await hapus("admin");
    expect((await pulih("admin", Buffer.from("bukan cadangan"))).body.message).toContain("rusak");
    expect((await pulih("admin", Buffer.alloc(5 * 1024 * 1024))).status).toBe(413);
    const wrong = { ...b, tables: { ...b.tables, Task: [{ id: "x", kolomAsing: 1 }] } };
    expect(await pulih("admin", Buffer.from(JSON.stringify(wrong)))).toMatchObject({ status: 400, body: { message: expect.stringContaining("tidak cocok") } });
    expect(await prisma.staff.count()).toBe(1);
    expect(await prisma.setting.count()).toBe(0);
  });

  it("berkas lain ditolak", () => {
    expect(() => readBackup(Buffer.from("bukan cadangan"))).toThrow("rusak");
    expect(() => readBackup(Buffer.from("{}"))).toThrow("bukan cadangan");
  });
});
