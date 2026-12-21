import { badRequest } from "./httpError";

/** Teks bersih. Kosong ditolak kalau `label` diisi. */
export function text(v: unknown, max: number, label?: string): string {
  const s = typeof v === "string" ? v.trim() : "";
  if (!s && label) throw badRequest(`${label} wajib diisi.`);
  if (s.length > max) throw badRequest(`${label ?? "Isian"} maksimal ${max} karakter.`);
  return s;
}

/** Waktu isian yang tertahan karena sinyal putus, dibatasi antara `from` dan sekarang. Tanpa `v` = sekarang. */
export function actionTime(v: unknown, from: Date): Date {
  const now = Date.now();
  return new Date(typeof v === "number" && Number.isFinite(v) ? Math.min(now, Math.max(v, from.getTime())) : now);
}
