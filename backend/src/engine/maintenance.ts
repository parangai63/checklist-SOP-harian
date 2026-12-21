// Jadwal maintenance dan langganan. Fungsi murni.

import { addDays } from "./rules";

/** every 0 = sekali saja. weekday: geser ke hari itu (0 Minggu), hanya untuk bulanan. window 0 = batas otomatis. */
export type Schedule = { every: number; unit: string; firstDue: string; weekday: number | null; window: number; since: string };
export type Done = { due: string; date: string };
export type Due = { due: string; state: "late" | "due" | "next"; age: number };

export const dayDiff = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
export function addMonths(date: string, n: number) {
  const [y, m, d] = date.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1 + n, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  return `${first.toISOString().slice(0, 8)}${String(Math.min(d, last)).padStart(2, "0")}`;
}

function nth(s: Schedule, k: number) {
  if (s.unit !== "m") return addDays(s.firstDue, k * s.every);
  const base = addMonths(s.firstDue, k * s.every);
  return s.weekday === null ? base : addDays(base, (s.weekday - new Date(`${base}T00:00:00Z`).getUTCDay() + 7) % 7);
}

/** Semua jatuh tempo dari `from` sampai `to`. */
export function dues(s: Schedule, from: string, to: string) {
  if (!s.every) return s.firstDue <= to ? [s.firstDue] : [];
  const step = s.unit === "m" ? s.every * 28 : s.every;
  const out: string[] = [];
  // Mulai sedikit sebelum `from`, jadi jadwal lama tidak diulang dari awal.
  for (let k = Math.max(0, Math.floor(dayDiff(s.firstDue, from) / (s.unit === "m" ? s.every * 31 : step)) - 1); ; k++) {
    const d = nth(s, k);
    if (d > to) return out;
    if (d >= from && d >= s.since) out.push(d);
  }
}

const interval = (s: Schedule) => (!s.every ? 30 : s.unit === "m" ? s.every * 30 : s.every);
/** Hari pengerjaan sebelum dianggap terlewat. */
export const graceOf = (s: Schedule) => s.window || (interval(s) <= 7 ? Math.max(1, interval(s)) : 7);
/** Berapa hari sebelum jatuh tempo mulai diingatkan dan boleh diselesaikan. */
export const leadOf = (s: Schedule) => (interval(s) <= 3 ? 1 : 3);

/**
 * Yang perlu dikerjakan sekarang: jatuh tempo terakhir yang belum selesai, atau yang berikutnya.
 * Begitu satu jadwal selesai, jadwal sebelum itu tidak ditagih lagi.
 */
export function maintState(s: Schedule, done: Done[], today: string): { current: Due | null; missed: number; last: string | null } {
  const closed = done.map((d) => d.due).sort().at(-1) ?? "";
  const grace = graceOf(s);
  const all = dues(s, addDays(today, -150), addDays(today, 800)).filter((d) => d > closed);
  const open = all.filter((d) => d <= today);
  const last = done.length ? done.map((d) => d.date).sort().at(-1)! : null;
  const view = (due: string): Due => {
    const age = dayDiff(due, today);
    return { due, age, state: age < 0 ? "next" : age < grace ? "due" : "late" };
  };
  const pick = open.at(-1) ?? all.find((d) => d > today);
  return { current: pick ? view(pick) : null, missed: open.slice(0, -1).filter((d) => view(d).state === "late").length, last };
}

const DAYS = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
export function repeatText(s: Schedule) {
  if (!s.every) return "Sekali saja";
  const n = (k: number, unit: string) => (k === 1 ? `Tiap ${unit}` : `Tiap ${k} ${unit}`);
  if (s.unit === "m") return n(s.every, "bulan") + (s.weekday === null ? "" : `, hari ${DAYS[s.weekday]}`);
  return s.every % 7 ? n(s.every, "hari") : n(s.every / 7, "minggu");
}
