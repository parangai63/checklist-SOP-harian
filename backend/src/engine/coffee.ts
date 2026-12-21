// Kalibrasi kopi: isian resep, perubahan antar catatan, dan teks ringkasnya. Fungsi murni.

export type LineType = "esp" | "fil";
export type Recipe = { grind: number | null; dose: number | null; yield: number | null; water: number | null; temp: number | null; ice: number | null; preinfusion: number | null; time: string };
export type Pour = { name: string; ml: number; at: string };

export const STATUS = { p: "PASS", m: "MONITOR", r: "RE-CALIBRATE" } as const;
export type CalStatus = keyof typeof STATUS;
export const TASTES: Record<string, string> = { ar: "Aroma", ac: "Acidity", sw: "Sweetness", bt: "Bitterness", bd: "Body", cl: "Clarity", ba: "Balance", af: "Aftertaste" };
export const REASONS: Record<string, string> = { rasa: "Rasa melenceng", beans: "Roast date atau beans berubah", alat: "Grinder atau mesin berubah", ruang: "Cuaca atau ruangan", salah: "Salah input", lain: "Lainnya" };

const NUMBERS: [keyof Omit<Recipe, "time">, number][] = [["grind", 999], ["dose", 200], ["yield", 500], ["water", 3000], ["temp", 100], ["ice", 2000], ["preinfusion", 120]];
export const EMPTY: Recipe = { grind: null, dose: null, yield: null, water: null, temp: null, ice: null, preinfusion: null, time: "" };

/** null kalau ada angka yang tidak masuk akal. */
export function readRecipe(v: unknown): Recipe | null {
  const x = (v ?? {}) as Record<string, unknown>;
  const out: Recipe = { ...EMPTY };
  for (const [k, max] of NUMBERS) {
    const n = x[k];
    if (n === null || n === undefined || n === "") continue;
    if (typeof n !== "number" || !Number.isFinite(n) || n < 0 || n > max) return null;
    out[k] = Math.round(n * 10) / 10;
  }
  const time = typeof x.time === "string" ? x.time.trim().replace(":", ".") : "";
  if (time && !/^\d{1,3}([.,]\d{1,2})?$/.test(time)) return null;
  return { ...out, time };
}

export function recipeMissing(type: LineType, r: Recipe) {
  const need: [string, unknown][] = type === "esp"
    ? [["grinder", r.grind], ["dose", r.dose], ["yield", r.yield], ["waktu ekstraksi", r.time]]
    : [["klik grinder", r.grind], ["kopi", r.dose], ["air total", r.water]];
  return need.filter(([, n]) => n === null || n === "" || n === 0).map(([l]) => l);
}

const num = (n: number | null) => (n === null ? "-" : String(n).replace(".", ","));
export function recipeText(type: LineType, r: Recipe) {
  if (type === "esp") return `grinder ${num(r.grind)}, ${num(r.dose)} g jadi ${num(r.yield)} g, ${r.time || "-"} detik${r.preinfusion ? `, pre-infusion ${num(r.preinfusion)} detik` : ""}`;
  return [`klik ${num(r.grind)}`, `${num(r.dose)} g kopi`, `${num(r.water)} ml air`, r.temp && `${num(r.temp)}°C`, r.ice && `es ${num(r.ice)} g`, r.time && `waktu ${r.time}`].filter(Boolean).join(", ");
}

/** "1 : 2", atau kosong kalau belum bisa dihitung. */
export function ratio(type: LineType, r: Recipe) {
  const out = type === "esp" ? r.yield : r.water;
  return r.dose && out ? `1 : ${num(Math.round((out / r.dose) * 10) / 10)}` : "";
}

const LABELS: [keyof Recipe, string][] = [["grind", "Grinder"], ["dose", "Dose"], ["yield", "Yield"], ["water", "Air"], ["temp", "Suhu"], ["ice", "Es"], ["time", "Waktu"]];
export const recipeDiff = (now: Recipe, old: Recipe) =>
  LABELS.filter(([k]) => now[k] !== null && old[k] !== null && now[k] !== "" && old[k] !== "" && now[k] !== old[k])
    .map(([k, l]) => `${l} ${typeof old[k] === "number" ? num(old[k] as number) : old[k]} menjadi ${typeof now[k] === "number" ? num(now[k] as number) : now[k]}`);

export type Confirm = { staffId: string; name: string; ok: boolean; note: string; at: string };
export type CalState = "new" | "none" | "same" | "waiting" | "skipped" | "noted" | "ok";
/** new belum diisi, none tidak dipakai, same resep lama, waiting menunggu dicicip, skipped tanpa rekan, noted ada catatan rasa. */
export function calState(e: { mode: string; confirms: Confirm[]; skippedBy: string | null } | null): CalState {
  if (!e) return "new";
  if (e.mode === "none") return "none";
  if (e.mode === "same") return "same";
  if (e.confirms.some((c) => !c.ok)) return "noted";
  if (e.confirms.length) return "ok";
  return e.skippedBy ? "skipped" : "waiting";
}
