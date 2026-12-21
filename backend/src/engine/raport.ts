// Rentang tanggal raport dan rekap jam kerja. Fungsi murni.

import { addDays } from "./rules";

export type PeriodKind = "d" | "w" | "m";
const lastDay = (month: string) => addDays(`${addDays(`${month}-28`, 4).slice(0, 7)}-01`, -1);

/** Harian, mingguan (Senin sampai Minggu), atau bulanan yang memuat tanggal ini. */
export function rangeOf(kind: PeriodKind, date: string) {
  if (kind === "d") return { from: date, to: date };
  if (kind === "m") return { from: `${date.slice(0, 7)}-01`, to: lastDay(date.slice(0, 7)) };
  const from = addDays(date, -((new Date(`${date}T00:00:00Z`).getUTCDay() + 6) % 7));
  return { from, to: addDays(from, 6) };
}

/** Siklus gaji tanggal 29 sampai 28, dinamai menurut bulan berakhirnya. Tanpa tanggal 29 di Februari, Maret mulai tanggal 1. */
export function cycleOf(month: string) {
  const before = addDays(`${month}-01`, -1).slice(0, 7);
  return { from: addDays(`${before}-28`, 1), to: `${month}-28` };
}
/** Nama siklus yang sedang berjalan pada tanggal ini. */
export const cycleMonth = (date: string) => (Number(date.slice(8)) >= 29 ? addDays(lastDay(date.slice(0, 7)), 1) : date).slice(0, 7);
export const monthRange = (month: string) => ({ from: `${month}-01`, to: lastDay(month) });

export function datesOf(from: string, to: string) {
  const out: string[] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) out.push(d);
  return out;
}
/** "Sering" = 3 hari berbeda dalam 7 hari. Beberapa kejadian di hari yang sama dihitung satu. */
export function isFrequent(dates: string[]) {
  const l = [...new Set(dates)].sort();
  return l.some((d, i) => i >= 2 && l[i - 2] > addDays(d, -7));
}
export const percent = (done: number, total: number) => (total ? Math.round((done / total) * 100) : null);
