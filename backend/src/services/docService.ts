// Resep, SOP, pengetahuan beans, dan materi belajar. Semua staf membaca, head dan admin mengubah dengan alasan.

import type { Doc, Prisma, Staff } from "@prisma/client";
import prisma from "../prismaClient";
import { DOC_KINDS, NOTE_KINDS, PROCESS, docDiff, emptyBody, isAdvanced, isBlank, pickOfDay, readBody, type DocBody, type DocKind } from "../engine/doc";
import { HttpError, badRequest, conflict, notFound } from "../lib/httpError";
import { logActivity } from "../lib/activity";
import { text } from "../lib/validate";
import { isReviewer, requireReviewer } from "./attendanceService";

type Body = Record<string, unknown>;
const kindOf = (v: unknown) => {
  if (typeof v !== "string" || !Object.hasOwn(DOC_KINDS, v)) throw notFound("Jenis dokumen tidak ditemukan.");
  return v as DocKind;
};
const bodyOf = (d: Doc) => d.body as unknown as DocBody;

const isLocked = (d: Doc, open: boolean) => d.kind === "learn" && !open && isAdvanced(d.group);

export async function listDocs(staff: Staff, q: Body) {
  const kind = kindOf(q.kind);
  const [docs, canEdit, items] = await Promise.all([
    prisma.doc.findMany({ where: { kind, cancelled: false }, orderBy: [{ order: "asc" }, { title: "asc" }] }), isReviewer(staff),
    kind === "pp" ? prisma.stockItem.findMany({ where: { active: true }, orderBy: { order: "asc" }, select: { id: true, name: true } }) : [],
  ]);
  const open = canEdit || staff.learnAll;
  return {
    kind, label: DOC_KINDS[kind], canEdit, items,
    learners: kind === "learn" && canEdit ? await prisma.staff.findMany({ where: { active: true, level: { in: ["senior", "junior"] } }, select: { id: true, name: true, learnAll: true }, orderBy: { name: "asc" } }) : [],
    process: kind === "bean" ? Object.entries(PROCESS).map(([id, p]) => ({ id, label: p.label, options: Object.entries(p.options).map(([o, label]) => ({ id: o, label })) })) : [],
    docs: docs.map((d) => {
      const locked = isLocked(d, open);
      return { id: d.id, title: d.title, group: d.group, locked, body: locked ? emptyBody() : bodyOf(d), blank: !locked && isBlank(bodyOf(d)), version: d.version, updatedBy: d.updatedBy, updatedAt: d.updatedAt };
    }),
  };
}

export async function docHistory(staff: Staff, id: string) {
  const d = await prisma.doc.findUnique({ where: { id } });
  if (!d) throw notFound("Dokumen ini tidak ditemukan.");
  if (isLocked(d, staff.learnAll || (await isReviewer(staff)))) throw new HttpError(403, "Materi ini belum dibuka untukmu.");
  return prisma.docLog.findMany({ where: { docId: id }, orderBy: { version: "desc" }, take: 50, select: { id: true, version: true, at: true, byName: true, reason: true, summary: true } });
}

/** Head membuka atau menutup materi Level 2 dan 3 untuk satu staf. */
export async function setLearner(staff: Staff, id: string, b: Body) {
  await requireReviewer(staff);
  if (typeof b.open !== "boolean") throw badRequest("Pilih buka atau tutup.");
  const open = b.open;
  await prisma.$transaction(async (tx) => {
    const s = await tx.staff.findUnique({ where: { id } });
    if (!s || !s.active) throw notFound("Staf tidak ditemukan.");
    if (s.id === staff.id) throw badRequest("Tidak bisa membuka untuk diri sendiri.");
    const { count } = await tx.staff.updateMany({ where: { id, learnAll: !open }, data: { learnAll: open } });
    if (count) await logActivity(tx, staff, { action: "update", entity: "staff", entityId: id, summary: `${open ? "Membuka" : "Menutup"} materi kopi lanjutan untuk ${s.name}` });
  });
}

/** Materi Level 1 hari ini, untuk halaman Tugas. */
export async function cardOfDay(bizDate: string) {
  const docs = await prisma.doc.findMany({ where: { kind: "learn", cancelled: false, group: { startsWith: "Level 1", mode: "insensitive" } }, orderBy: [{ order: "asc" }, { title: "asc" }] });
  const d = pickOfDay(docs.filter((x) => !isBlank(bodyOf(x))), bizDate);
  if (!d) return null;
  const t = bodyOf(d).sections[0]?.items[0]?.text ?? bodyOf(d).note;
  return { id: d.id, title: d.title, text: t.length > 140 ? `${t.slice(0, 139).trimEnd()}…` : t };
}

async function findBean(id: string) {
  const d = await prisma.doc.findUnique({ where: { id } });
  if (!d || d.cancelled || d.kind !== "bean") throw notFound("Beans ini tidak ditemukan.");
  return d;
}

/** Ngulik: catatan tim tentang beans. Yang disembunyikan hanya dikirim ke penulisnya, head, dan admin. */
export async function listNotes(staff: Staff, docId: string) {
  await findBean(docId);
  const reviewer = await isReviewer(staff);
  const list = await prisma.beanNote.findMany({ where: { docId, cancelled: false, ...(reviewer ? {} : { OR: [{ hidden: false }, { staffId: staff.id }] }) }, orderBy: { at: "desc" }, take: 100 });
  return { kinds: Object.entries(NOTE_KINDS).map(([id, label]) => ({ id, label })), notes: list.map((n) => ({ id: n.id, kind: NOTE_KINDS[n.kind] ?? n.kind, text: n.text, hidden: n.hidden, by: n.staffName, at: n.at, canDelete: reviewer || n.staffId === staff.id })) };
}

export async function addNote(staff: Staff, docId: string, b: Body) {
  const d = await findBean(docId);
  if (typeof b.kind !== "string" || !Object.hasOwn(NOTE_KINDS, b.kind)) throw badRequest("Pilih jenis catatannya.");
  const data = { docId, kind: b.kind, text: text(b.text, 400, "Catatan"), hidden: b.hidden === true, staffId: staff.id, staffName: staff.name, at: new Date() };
  await prisma.$transaction(async (tx) => {
    const n = await tx.beanNote.create({ data });
    await logActivity(tx, staff, { action: "create", entity: "beanNotes", entityId: n.id, summary: `Menulis catatan beans ${d.title}` });
  });
}

export async function deleteNote(staff: Staff, id: string) {
  const n = await prisma.beanNote.findUnique({ where: { id }, include: { doc: { select: { title: true } } } });
  const reviewer = await isReviewer(staff);
  if (!n || n.cancelled || (n.hidden && !reviewer && n.staffId !== staff.id)) throw notFound("Catatan ini tidak ditemukan.");
  if (!reviewer && n.staffId !== staff.id) throw new HttpError(403, "Hanya penulisnya atau head yang bisa menghapus.");
  await prisma.$transaction([
    prisma.beanNote.update({ where: { id }, data: { cancelled: true } }),
    logActivity(prisma, staff, { action: "delete", entity: "beanNotes", entityId: id, summary: `Menghapus catatan beans ${n.doc.title} milik ${n.staffName}` }),
  ]);
}

async function read(tx: Prisma.TransactionClient, kind: string, b: Body, id?: string) {
  const title = text(b.title, 80, "Nama");
  const body = readBody(b.body, kind);
  if (body.itemId && !(await tx.stockItem.count({ where: { id: body.itemId } }))) throw badRequest("Bahan prepare tidak ditemukan.");
  const twin = await tx.doc.findFirst({ where: { kind, cancelled: false, title: { equals: title, mode: "insensitive" }, ...(id ? { NOT: { id } } : {}) } });
  if (twin) throw conflict(`"${twin.title}" sudah ada.`);
  return { title, group: text(b.group, 60), body };
}
const json = (b: DocBody) => b as unknown as Prisma.InputJsonObject;
const lock = (tx: Prisma.TransactionClient) => tx.$executeRaw`SELECT pg_advisory_xact_lock(4200, 9)`;

export async function createDoc(staff: Staff, b: Body) {
  await requireReviewer(staff);
  const kind = kindOf(b.kind);
  return prisma.$transaction(async (tx) => {
    await lock(tx);
    const d = await read(tx, kind, b);
    const last = await tx.doc.aggregate({ where: { kind, group: d.group }, _max: { order: true } });
    const doc = await tx.doc.create({ data: { ...d, kind, body: json(d.body), order: (last._max.order ?? 9_000) + 1, updatedBy: staff.name, updatedAt: new Date() } });
    await tx.docLog.create({ data: { docId: doc.id, version: 1, at: new Date(), byName: staff.name, reason: "Dokumen baru", summary: "Dibuat" } });
    await logActivity(tx, staff, { action: "create", entity: "docs", entityId: doc.id, summary: `Menambah ${DOC_KINDS[kind].toLowerCase()} ${d.title}` });
    return { id: doc.id };
  });
}

export async function updateDoc(staff: Staff, id: string, b: Body) {
  await requireReviewer(staff);
  await prisma.$transaction(async (tx) => {
    await lock(tx);
    const old = await tx.doc.findUnique({ where: { id } });
    if (!old || old.cancelled) throw notFound("Dokumen ini tidak ditemukan.");
    if (old.version !== b.version) throw conflict("Dokumen ini baru saja diubah orang lain. Muat ulang lalu coba lagi.");
    const kind = old.kind as DocKind;
    const label = DOC_KINDS[kind].toLowerCase();
    const add = (version: number, reason: string, summary: string) => tx.docLog.create({ data: { docId: id, version, at: new Date(), byName: staff.name, reason, summary } });
    if (b.remove === true) {
      const reason = text(b.reason, 200, "Alasan menghapus");
      await tx.doc.update({ where: { id }, data: { cancelled: true, version: { increment: 1 } } });
      await add(old.version + 1, reason, "Dihapus");
      return void (await logActivity(tx, staff, { action: "delete", entity: "docs", entityId: id, summary: `Menghapus ${label} ${old.title}: ${reason}` }));
    }
    const d = await read(tx, kind, b, id);
    const summary = docDiff({ ...old, body: bodyOf(old) }, d);
    if (!summary) return;
    const reason = isBlank(bodyOf(old)) ? "Pertama diisi" : text(b.reason, 200, "Alasan perubahan");
    await tx.doc.update({ where: { id }, data: { ...d, body: json(d.body), version: { increment: 1 }, updatedBy: staff.name, updatedAt: new Date() } });
    await add(old.version + 1, reason, summary);
    await logActivity(tx, staff, { action: "update", entity: "docs", entityId: id, summary: `Mengubah ${label} ${d.title}: ${reason}` });
  });
}

/** Resep yang dikaitkan ke bahan prepare, untuk halaman stok. */
export async function recipeOfItems(): Promise<Record<string, string>> {
  const docs = await prisma.doc.findMany({ where: { kind: "pp", cancelled: false } });
  return Object.fromEntries(docs.flatMap((d) => (bodyOf(d).itemId ? [[bodyOf(d).itemId!, d.id]] : [])));
}
