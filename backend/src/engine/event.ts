// Jenis pengumuman dan kapan masing-masing disorot di halaman Tugas. Fungsi murni.

import { addDays } from "./rules";

export const EVENT_KINDS = { ev: "Event", mt: "Meeting", rs: "Reservasi", tk: "Task", an: "Pengumuman" } as const;
export type EventKind = keyof typeof EVENT_KINDS;
export const CUSTOMER_SOURCES = { dt: "Datang langsung", ig: "Instagram", tm: "Teman atau keluarga", ln: "Lainnya" } as const;

type E = { kind: string; date: string; important: boolean; doneAt: Date | null };
/** Hari ini dan besok. Yang penting tampil 3 hari sebelumnya, task sampai selesai, pengumuman selama 3 hari. */
export function isHighlighted(e: E, today: string) {
  if (e.kind === "tk") return !e.doneAt && e.date <= addDays(today, e.important ? 3 : 1);
  if (e.kind === "an") return e.date <= today && today <= addDays(e.date, 2);
  return e.date >= today && e.date <= addDays(today, e.important ? 3 : 1);
}
export const isOpenEvent = (e: E, today: string) => (e.kind === "tk" ? !e.doneAt : e.kind === "an" ? today <= addDays(e.date, 2) : e.date >= today);

/** Nomor HP Indonesia menjadi 08xx. Kosong kalau tidak masuk akal. */
export function cleanPhone(v: unknown) {
  const d = typeof v === "string" ? v.replace(/\D/g, "").replace(/^62/, "0") : "";
  return /^0\d{8,14}$/.test(d) ? d : "";
}
export const maskPhone = (p: string) => (p ? `${p.slice(0, 4)}xxxx${p.slice(-3)}` : "");

/** Hari menuju ulang tahun berikutnya, 0 = hari ini. */
export function birthdayIn(birthday: string, today: string) {
  if (!birthday) return null;
  const [m, d] = birthday.split("-").map(Number);
  const now = Date.parse(today);
  const year = Number(today.slice(0, 4));
  const next = [year, year + 1].map((y) => Date.UTC(y, m - 1, d)).find((t) => t >= now)!;
  return Math.round((next - now) / 86_400_000);
}
