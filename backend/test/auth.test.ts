// Alur login, perangkat, dan staf lewat HTTP ke app sungguhan dan PostgreSQL sungguhan.

import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import type { AddressInfo } from "net";
import type { Server } from "http";
import app from "../src/app";
import prisma from "../src/prismaClient";
import { hashSecret } from "../src/lib/secret";
import { setShopCode } from "../src/services/deviceService";

let server: Server;
let base: string;
let pinHash: string;
const CODE = "kode-kedai-tes";
const PIN = "25802580";

beforeAll(async () => {
  server = app.listen(0);
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
  pinHash = await hashSecret(PIN);
});
afterAll(async () => {
  server.close();
  await prisma.$disconnect();
});

beforeEach(async () => {
  await prisma.$executeRaw`TRUNCATE staff, devices, sessions, throttles, settings, activity_logs CASCADE`;
  await setShopCode(CODE, { id: null, name: "tes" });
  await prisma.staff.createMany({
    data: [
      { id: "u-admin", name: "Admin", level: "admin", pinHash, mustChangePin: false },
      { id: "u-hana", name: "Hana", level: "head", pinHash, mustChangePin: false },
      { id: "u-juno", name: "Juno", level: "junior", pinHash, mustChangePin: false },
    ],
  });
});

type Auth = { device?: string; token?: string };
async function call(method: string, path: string, auth: Auth = {}, body?: unknown) {
  const res = await fetch(base + path, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(auth.device ? { "X-Device-Token": auth.device } : {}),
      ...(auth.token ? { Authorization: `Bearer ${auth.token}` } : {}),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  return { status: res.status, body: text ? JSON.parse(text) : null, text };
}
const device = async () => (await call("POST", "/auth/device", {}, { code: CODE, label: "Tablet" })).body.deviceToken as string;
async function signIn(staffId: string, d?: string, pin = PIN): Promise<Required<Auth>> {
  const dev = d ?? (await device());
  const r = await call("POST", "/auth/login", { device: dev }, { staffId, pin });
  expect(r.status).toBe(200);
  return { device: dev, token: r.body.token };
}

describe("perangkat", () => {
  it("nama staf dan login tertutup sebelum perangkat terdaftar", async () => {
    expect((await call("GET", "/auth/names")).body.code).toBe("DEVICE");
    expect((await call("POST", "/auth/login", {}, { staffId: "u-admin", pin: PIN })).status).toBe(401);
    expect((await call("GET", "/auth/names", { device: await device() })).body).toHaveLength(3);
  });

  it("kode salah dibatasi 10 kali walau dikirim bersamaan", async () => {
    const rs = await Promise.all(Array.from({ length: 15 }, () => call("POST", "/auth/device", {}, { code: "salah-semua", label: "X" })));
    expect(rs.filter((r) => r.status === 401)).toHaveLength(10);
    expect(rs.filter((r) => r.status === 429)).toHaveLength(5);
    expect((await call("POST", "/auth/device", {}, { code: CODE, label: "X" })).status).toBe(429);
  });

  it("akses perangkat yang dicabut langsung berhenti", async () => {
    const admin = await signIn("u-admin");
    const juno = await signIn("u-juno");
    const list = (await call("GET", "/admin/devices", admin)).body;
    const other = list.find((d: { current: boolean }) => !d.current);
    expect((await call("DELETE", `/admin/devices/${other.id}`, admin)).status).toBe(204);
    expect((await call("GET", "/auth/me", juno)).body.code).toBe("DEVICE");
  });
});

describe("login", () => {
  it("respons tidak pernah memuat hash PIN", async () => {
    const admin = await signIn("u-admin");
    for (const p of ["/auth/names", "/auth/me", "/admin/staff", "/admin/activity"]) {
      expect((await call("GET", p, admin)).text).not.toContain("scrypt");
    }
  });

  it("PIN salah 5 kali mengunci akun, juga saat dikirim bersamaan", async () => {
    const d = await device();
    const rs = await Promise.all(Array.from({ length: 12 }, () => call("POST", "/auth/login", { device: d }, { staffId: "u-juno", pin: "99999999" })));
    expect(rs.filter((r) => r.status === 401).length).toBeLessThanOrEqual(5);
    expect(rs.every((r) => r.status === 401 || r.status === 429)).toBe(true);
    expect((await call("POST", "/auth/login", { device: d }, { staffId: "u-juno", pin: PIN })).status).toBe(429);
    expect((await prisma.staff.findUniqueOrThrow({ where: { id: "u-juno" } })).lockedUntil).not.toBeNull();
    // Akun lain tidak ikut terkunci.
    await signIn("u-hana", d);
  });

  it("login berhasil mengembalikan hitungan salah ke nol", async () => {
    const d = await device();
    for (let i = 0; i < 4; i++) await call("POST", "/auth/login", { device: d }, { staffId: "u-juno", pin: "99999999" });
    await signIn("u-juno", d);
    expect((await prisma.staff.findUniqueOrThrow({ where: { id: "u-juno" } })).failedLogins).toBe(0);
  });

  it("kunci terbuka sendiri setelah waktunya lewat", async () => {
    await prisma.staff.update({ where: { id: "u-juno" }, data: { failedLogins: 5, lockedUntil: new Date(Date.now() - 1000) } });
    await signIn("u-juno");
  });

  it("token sesi tidak berlaku di perangkat lain, setelah keluar, atau setelah kedaluwarsa", async () => {
    const a = await signIn("u-juno");
    expect((await call("GET", "/auth/me", { device: await device(), token: a.token })).body.code).toBe("SESSION");
    expect((await call("POST", "/auth/logout", a)).status).toBe(204);
    expect((await call("GET", "/auth/me", a)).status).toBe(401);
    const b = await signIn("u-juno");
    await prisma.session.updateMany({ data: { expiresAt: new Date(Date.now() - 1000) } });
    expect((await call("GET", "/auth/me", b)).status).toBe(401);
  });
});

describe("ganti PIN", () => {
  it("PIN awal wajib diganti sebelum membuka data lain", async () => {
    const admin = await signIn("u-admin");
    const made = (await call("POST", "/admin/staff", admin, { name: "Wira", level: "admin" })).body;
    const wira = await signIn(made.staff.id, undefined, made.pin);
    expect((await call("GET", "/admin/staff", wira)).body.code).toBe("PIN");
    expect((await call("PUT", "/auth/pin", wira, { newPin: "12345678" })).status).toBe(400);
    for (const salah of ["7193", "7193719", "719371937", "7193719a"]) {
      expect((await call("PUT", "/auth/pin", wira, { newPin: salah })).status, salah).toBe(400);
    }
    expect((await call("PUT", "/auth/pin", wira, { newPin: made.pin })).status).toBe(400);
    expect((await call("PUT", "/auth/pin", wira, { newPin: "71937193" })).body.mustChangePin).toBe(false);
    expect((await call("GET", "/admin/staff", wira)).status).toBe(200);
  });

  it("butuh PIN lama dan mengeluarkan sesi lain", async () => {
    const a = await signIn("u-juno");
    const b = await signIn("u-juno");
    expect((await call("PUT", "/auth/pin", a, { oldPin: "00000000", newPin: "71937193" })).status).toBe(400);
    expect((await call("PUT", "/auth/pin", a, { oldPin: PIN, newPin: "71937193" })).status).toBe(200);
    expect((await call("GET", "/auth/me", a)).status).toBe(200);
    expect((await call("GET", "/auth/me", b)).status).toBe(401);
  });
});

describe("staf", () => {
  it("head dan junior ditolak di semua alamat admin", async () => {
    for (const id of ["u-hana", "u-juno"]) {
      const s = await signIn(id);
      const tries: [string, string][] = [
        ["GET", "/admin/staff"], ["POST", "/admin/staff"], ["PATCH", "/admin/staff/u-juno"], ["POST", "/admin/staff/u-admin/reset-pin"],
        ["GET", "/admin/devices"], ["DELETE", "/admin/devices/x"], ["PUT", "/admin/shop-code"], ["GET", "/admin/activity"],
      ];
      for (const [m, p] of tries) expect((await call(m, p, s, m === "GET" ? undefined : {})).status, `${id} ${m} ${p}`).toBe(403);
    }
  });

  it("ID mengikuti pola lama dan nama kembar ditolak", async () => {
    const admin = await signIn("u-admin");
    const r = await call("POST", "/admin/staff", admin, { name: "  Sari   Dewi ", level: "junior" });
    expect(r.body.staff).toMatchObject({ id: "u-saridewi", name: "Sari Dewi", mustChangePin: true });
    expect(r.body.pin).toMatch(/^\d{8}$/);
    expect((await call("POST", "/admin/staff", admin, { name: "sari dewi", level: "junior" })).status).toBe(409);
  });

  it("perubahan dengan versi lama ditolak, dan yang berhasil tercatat di riwayat", async () => {
    const admin = await signIn("u-admin");
    expect((await call("PATCH", "/admin/staff/u-juno", admin, { level: "senior", version: 1 })).body.version).toBe(2);
    expect((await call("PATCH", "/admin/staff/u-juno", admin, { level: "head", version: 1 })).status).toBe(409);
    const log = (await call("GET", "/admin/activity", admin)).body[0];
    expect(log).toMatchObject({ actorId: "u-admin", entityId: "u-juno", changes: { Level: ["Junior bar", "Senior bar"] } });
  });

  it("selalu tersisa minimal satu admin, walau dua admin saling menurunkan bersamaan", async () => {
    const admin = await signIn("u-admin");
    expect((await call("PATCH", "/admin/staff/u-admin", admin, { level: "head", version: 1 })).status).toBe(400);
    await prisma.staff.update({ where: { id: "u-hana" }, data: { level: "admin" } });
    const hana = await signIn("u-hana");
    const rs = await Promise.all([
      call("PATCH", "/admin/staff/u-hana", admin, { level: "junior", version: 1 }),
      call("PATCH", "/admin/staff/u-admin", hana, { level: "junior", version: 1 }),
    ]);
    expect(rs.filter((r) => r.status === 200)).toHaveLength(1);
    expect(await prisma.staff.count({ where: { level: "admin", active: true } })).toBe(1);
  });

  it("nonaktif dan reset PIN langsung mengeluarkan staf", async () => {
    const admin = await signIn("u-admin");
    const juno = await signIn("u-juno");
    const { pin } = (await call("POST", "/admin/staff/u-juno/reset-pin", admin)).body;
    expect((await call("GET", "/auth/me", juno)).status).toBe(401);
    const again = await signIn("u-juno", undefined, pin);
    await call("PATCH", "/admin/staff/u-juno", admin, { active: false, version: 1 });
    expect((await call("GET", "/auth/me", again)).status).toBe(401);
    expect((await call("POST", "/auth/login", { device: again.device }, { staffId: "u-juno", pin })).status).toBe(401);
  });
});
