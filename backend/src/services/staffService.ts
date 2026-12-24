import type { Prisma, Staff, StaffLevel } from "@prisma/client";
import prisma from "../prismaClient";
import { badRequest, conflict, notFound } from "../lib/httpError";
import { type Actor, type Changes, logActivity } from "../lib/activity";
import { hashSecret, randomPin } from "../lib/secret";

const LEVELS: StaffLevel[] = ["admin", "head", "senior", "junior"];
const LEVEL_LABEL: Record<StaffLevel, string> = { admin: "Admin", head: "Head bar", senior: "Senior bar", junior: "Junior bar" };

export const toPublicStaff = (s: Staff) => ({
  id: s.id, name: s.name, level: s.level, canSubHead: s.canSubHead, active: s.active, mustChangePin: s.mustChangePin, version: s.version,
});

/** Untuk admin: ditambah status terkunci. PIN dan hash-nya tidak pernah keluar dari server. */
const toAdminStaff = (s: Staff) => ({ ...toPublicStaff(s), locked: !!s.lockedUntil && s.lockedUntil.getTime() > Date.now() });

const cleanName = (v: unknown) => {
  const name = typeof v === "string" ? v.trim().replace(/\s+/g, " ") : "";
  if (!name) throw badRequest("Nama wajib diisi.");
  if (name.length > 40) throw badRequest("Nama maksimal 40 huruf.");
  return name;
};
const cleanLevel = (v: unknown) => {
  if (!LEVELS.includes(v as StaffLevel)) throw badRequest("Level tidak dikenal.");
  return v as StaffLevel;
};

/** Perubahan staf berjalan satu per satu, supaya cek nama kembar dan admin terakhir tidak balapan. */
const lockStaff = (tx: Prisma.TransactionClient) => tx.$executeRaw`SELECT pg_advisory_xact_lock(4200, 1)`;

async function assertNameFree(tx: Prisma.TransactionClient, name: string, exceptId = "") {
  const taken = await tx.staff.findFirst({ where: { name: { equals: name, mode: "insensitive" }, NOT: { id: exceptId } } });
  if (taken) throw conflict(`Nama "${taken.name}" sudah dipakai${taken.active ? "" : " akun nonaktif. Aktifkan lagi akun itu kalau orangnya sama"}.`);
}

/** Pola ID app lama: u-nama. Ditambah angka kalau sudah terpakai. */
async function freeId(tx: Prisma.TransactionClient, name: string) {
  const base = `u-${name.toLowerCase().replace(/[^a-z0-9]/g, "") || "staf"}`;
  for (let i = 1; ; i++) {
    const id = i === 1 ? base : `${base}-${i}`;
    if (!(await tx.staff.findUnique({ where: { id } }))) return id;
  }
}

export async function listStaff() {
  const rows = await prisma.staff.findMany({ orderBy: [{ active: "desc" }, { level: "asc" }, { name: "asc" }] });
  return rows.map(toAdminStaff);
}

export async function createStaff(body: { name?: unknown; level?: unknown; canSubHead?: unknown }, actor: Actor) {
  const name = cleanName(body.name);
  const level = cleanLevel(body.level);
  const pin = randomPin();
  const pinHash = await hashSecret(pin);
  const staff = await prisma.$transaction(async (tx) => {
    await lockStaff(tx);
    await assertNameFree(tx, name);
    const s = await tx.staff.create({ data: { id: await freeId(tx, name), name, level, canSubHead: body.canSubHead === true, pinHash } });
    await logActivity(tx, actor, { action: "create", entity: "staff", entityId: s.id, summary: `Menambah staf "${name}" (${LEVEL_LABEL[level]})` });
    return s;
  });
  return { staff: toAdminStaff(staff), pin };
}

export async function updateStaff(
  id: string,
  body: { name?: unknown; level?: unknown; canSubHead?: unknown; active?: unknown; version?: unknown },
  actor: Actor,
) {
  return prisma.$transaction(async (tx) => {
    await lockStaff(tx);
    const before = await tx.staff.findUnique({ where: { id } });
    if (!before) throw notFound("Staf tidak ditemukan.");
    if (body.version !== before.version) throw conflict("Data staf ini baru saja diubah orang lain. Muat ulang lalu coba lagi.");

    const data: Partial<Pick<Staff, "name" | "level" | "canSubHead" | "active">> = {};
    const changes: Changes = {};
    if (body.name !== undefined) {
      const name = cleanName(body.name);
      if (name !== before.name) {
        await assertNameFree(tx, name, id);
        data.name = name;
        changes.Nama = [before.name, name];
      }
    }
    if (body.level !== undefined) {
      const level = cleanLevel(body.level);
      if (level !== before.level) {
        data.level = level;
        changes.Level = [LEVEL_LABEL[before.level], LEVEL_LABEL[level]];
      }
    }
    for (const [key, label] of [["canSubHead", "Head pengganti"], ["active", "Aktif"]] as const) {
      const v = body[key];
      if (v === undefined) continue;
      if (typeof v !== "boolean") throw badRequest(`${label} harus ya atau tidak.`);
      if (v !== before[key]) {
        data[key] = v;
        changes[label] = [before[key], v];
      }
    }
    if (!Object.keys(data).length) return toAdminStaff(before);

    if (data.active === false && id === actor.id) throw badRequest("Akun yang sedang dipakai tidak bisa dinonaktifkan.");
    const losesAdmin = before.level === "admin" && before.active && ((data.level && data.level !== "admin") || data.active === false);
    if (losesAdmin && !(await tx.staff.count({ where: { level: "admin", active: true, NOT: { id } } }))) {
      throw badRequest("Harus ada minimal satu admin aktif.");
    }

    const s = await tx.staff.update({ where: { id }, data: { ...data, version: { increment: 1 } } });
    if (data.active === false) await tx.session.deleteMany({ where: { staffId: id } });
    await logActivity(tx, actor, { action: "update", entity: "staff", entityId: id, summary: `Mengubah data staf "${s.name}"`, changes });
    return toAdminStaff(s);
  });
}

/** Ganti nama sendiri. Hanya nama yang diteruskan, jadi level dan hak lain tidak bisa ikut diubah. */
export const changeOwnName = (staff: Staff, body: { name?: unknown }) => updateStaff(staff.id, { name: body.name ?? "", version: staff.version }, staff);

/** PIN awal baru, kunci dibuka, dan semua sesi staf itu dikeluarkan. */
export async function resetPin(id: string, actor: Actor) {
  if (id === actor.id) throw badRequest("Untuk akun sendiri, pakai Ganti PIN di Profil.");
  const s = await prisma.staff.findUnique({ where: { id } });
  if (!s) throw notFound("Staf tidak ditemukan.");
  const pin = randomPin();
  await prisma.$transaction([
    prisma.staff.update({ where: { id }, data: { pinHash: await hashSecret(pin), mustChangePin: true, failedLogins: 0, lockedUntil: null } }),
    prisma.session.deleteMany({ where: { staffId: id } }),
    logActivity(prisma, actor, { action: "update", entity: "staff", entityId: id, summary: `Mereset PIN "${s.name}"` }),
  ]);
  return { pin };
}
