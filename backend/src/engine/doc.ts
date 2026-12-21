// Isi dokumen: resep, SOP, pengetahuan beans, dan materi belajar memakai bentuk yang sama. Fungsi murni.

import { isDate } from "./rules";

export const DOC_KINDS = { pp: "Resep prepare", rm: "Resep menu", kp: "Pengetahuan produk", sop: "SOP", bean: "Beans", learn: "Belajar kopi" } as const;
export type DocKind = keyof typeof DOC_KINDS;

type Info = { label: string; value: string };
type Ingredient = { name: string; qty: string; unit: string };
type Section = { title: string; items: { text: string; hint: string }[] };
export type DocBody = { info: Info[]; ingredients: Ingredient[]; sections: Section[]; note: string; itemId?: string; process?: Record<string, string> };

export const NOTE_KINDS: Record<string, string> = { cp: "Cicip", id: "Ide", tm: "Pertanyaan tamu", ln: "Lain" };

/** Kartu proses beans. Pilihannya tetap supaya istilah yang dipakai semua orang sama. */
export const PROCESS: Record<string, { label: string; options: Record<string, string> }> = {
  bp: { label: "Proses dasar", options: { nat: "Natural", wash: "Washed", honey: "Honey", wh: "Wet-hulled" } },
  fs: { label: "Gaya fermentasi", options: { wild: "Wild (tanpa kultur)", ino: "Inoculated (kultur ditambahkan)", co: "Co-fermented (buah ditambahkan)", sup: "Supplemented (gula ditambahkan)", inf: "Infused (perisa saat fermentasi)", fla: "Flavored (perisa di akhir)" } },
  og: { label: "Oksigen", options: { aer: "Aerobic (terbuka)", semi: "Semi-anaerobic", ana: "Anaerobic (tertutup)", siaf: "SIAF", co2: "CO₂ diinjeksi" } },
  wm: { label: "Air dan medium", options: { dry: "Tanpa air", water: "Air ditambahkan", sub: "Terendam" } },
};
for (const p of Object.values(PROCESS)) p.options["?"] = "Belum diketahui";
export const PROCESS_TEXT: Record<string, string> = { tv: "Waktu dan suhu fermentasi", dr: "Pengeringan", si: "Sumber info", sd: "Tanggal info" };

function readProcess(v: unknown) {
  const p = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const out: Record<string, string> = {};
  for (const [k, { options }] of Object.entries(PROCESS)) if (typeof p[k] === "string" && Object.hasOwn(options, p[k] as string)) out[k] = p[k] as string;
  for (const k of ["tv", "dr", "si"]) if (str(p[k], 120)) out[k] = str(p[k], 120);
  if (isDate(p.sd)) out.sd = p.sd;
  return Object.keys(out).length ? out : undefined;
}
const processText = (p: DocBody["process"], k: string) => (p?.[k] ? PROCESS[k]?.options[p[k]] ?? p[k] : "-");

/** Materi Level 2 ke atas dikenali dari nama kelompoknya. */
export const isAdvanced = (group: string) => /^level\s*[2-9]/i.test(group);
/** Satu materi dasar per hari, bergiliran menurut tanggal. */
export const pickOfDay = <T>(list: T[], date: string): T | undefined => list[Math.floor(Date.parse(`${date}T00:00:00Z`) / 86_400_000) % list.length];
export const emptyBody = (): DocBody => ({ info: [], ingredients: [], sections: [], note: "" });
export const isBlank = (b: DocBody) => !b.info.length && !b.ingredients.length && !b.sections.length && !b.note && !b.process;

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const rows = (v: unknown, max: number) => (Array.isArray(v) ? v.slice(0, max).map((x) => (x && typeof x === "object" ? (x as Record<string, unknown>) : {})) : []);

export function readBody(v: unknown, kind?: string): DocBody {
  const b = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const itemId = str(b.itemId, 60);
  const process = kind === "bean" ? readProcess(b.process) : undefined;
  return {
    info: rows(b.info, 30).map((x) => ({ label: str(x.label, 60), value: str(x.value, 500) })).filter((x) => x.label && x.value),
    ingredients: rows(b.ingredients, 40).map((x) => ({ name: str(x.name, 60), qty: str(x.qty, 20), unit: str(x.unit, 12) })).filter((x) => x.name),
    sections: rows(b.sections, 40).map((s) => ({ title: str(s.title, 160), items: rows(s.items, 120).map((i) => ({ text: str(i.text, 1500), hint: str(i.hint, 400) })).filter((i) => i.text) })).filter((s) => s.items.length),
    note: str(b.note, 1000), ...(itemId ? { itemId } : {}), ...(process ? { process } : {}),
  };
}

type Version = { title: string; group: string; body: DocBody };
const amount = (i: Ingredient) => [i.qty, i.unit].filter(Boolean).join(" ") || "-";
/** Ringkasan perubahan untuk riwayat. Kosong = tidak ada yang berubah. */
export function docDiff(a: Version, b: Version) {
  const out: string[] = [];
  if (a.title !== b.title) out.push(`Nama: ${a.title} menjadi ${b.title}`);
  if (a.group !== b.group) out.push(`Kelompok: ${a.group || "-"} menjadi ${b.group || "-"}`);
  const pairs = <T,>(x: T[], y: T[], key: (t: T) => string, show: (t: T) => string, label: string) => {
    const k = (t: T) => key(t).toLowerCase();
    for (const n of y) {
      const o = x.find((i) => k(i) === k(n));
      if (!o) out.push(`${label} baru: ${key(n)} ${show(n)}`);
      else if (show(o) !== show(n)) out.push(`${key(n)}: ${show(o)} menjadi ${show(n)}`);
    }
    for (const o of x) if (!y.some((n) => k(n) === k(o))) out.push(`${label} dihapus: ${key(o)}`);
  };
  pairs(a.body.info, b.body.info, (i) => i.label, (i) => i.value, "Keterangan");
  pairs(a.body.ingredients, b.body.ingredients, (i) => i.name, amount, "Bahan");
  // PostgreSQL mengubah urutan kolom JSON, jadi keduanya dirapikan dulu sebelum dibandingkan.
  const [x, y] = [readBody(a.body), readBody(b.body)];
  if (JSON.stringify(x.ingredients) !== JSON.stringify(y.ingredients) && !out.length) out.push("Urutan bahan diubah");
  if (JSON.stringify(x.sections) !== JSON.stringify(y.sections)) out.push("Langkah atau isi diubah");
  for (const [k, label] of [...Object.entries(PROCESS).map(([id, p]) => [id, p.label]), ...Object.entries(PROCESS_TEXT)]) {
    const [from, to] = [processText(a.body.process, k), processText(b.body.process, k)];
    if (from !== to) out.push(`${label}: ${from} menjadi ${to}`);
  }
  if (a.body.note !== b.body.note) out.push("Catatan diubah");
  if (a.body.itemId !== b.body.itemId) out.push("Kaitan bahan prepare diubah");
  return out.join("; ").slice(0, 1000);
}
