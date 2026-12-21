// Aturan waktu, shift, dan posisi. Fungsi murni tanpa database, supaya mudah dites.
// "Menit" selalu dihitung dari 00.00 WIB pada hari kerja; lewat tengah malam = 1440 ke atas.

export type Shift = "pg" | "sr";
export type JobHour = "pg" | "m1" | "m2" | "sr";
export type Position = "hb" | "br" | "rn" | "hp" | "ks";
export type Stage = "op" | "cp" | "sw" | "cl" | "ru" | "pri" | "bk" | "tk";

const MIN = 60_000;
const WIB = 7 * 60 * MIN;
const hm = (h: number, m = 0) => h * 60 + m;

/** Hari kerja berganti jam 03.00 WIB. */
export const bizDate = (t: Date) => new Date(t.getTime() + WIB - 3 * 60 * MIN).toISOString().slice(0, 10);
/** Menit dari 00.00 WIB tanggal `date` sampai `t`, detik diabaikan. */
export const minOn = (date: string, t: Date) => Math.floor((t.getTime() - Date.parse(`${date}T00:00:00+07:00`)) / MIN);
export const atMin = (date: string, min: number) => new Date(Date.parse(`${date}T00:00:00+07:00`) + min * MIN);
export const addDays = (date: string, n: number) => new Date(Date.parse(`${date}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
export const hhmm = (min: number) => `${String(Math.floor(min / 60) % 24).padStart(2, "0")}.${String(min % 60).padStart(2, "0")}`;
export const isDate = (v: unknown): v is string => typeof v === "string" && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().slice(0, 10) === v;

/** "HH:MM" menjadi menit hari kerja. 00.00 sampai 02.59 dianggap lewat tengah malam. */
export function parseBizTime(v: unknown): number | null {
  const m = typeof v === "string" ? /^([01]\d|2[0-3])[:.]([0-5]\d)$/.exec(v) : null;
  if (!m) return null;
  const n = hm(Number(m[1]), Number(m[2]));
  return n < hm(3) ? n + 1440 : n;
}

export const JOB_HOURS: Record<JobHour, { label: string; start: number; end: number }> = {
  pg: { label: "Pagi", start: hm(6), end: hm(15) },
  m1: { label: "Middle 1", start: hm(9), end: hm(18) },
  m2: { label: "Middle 2", start: hm(13), end: hm(22) },
  sr: { label: "Sore", start: hm(15), end: hm(24) },
};
export const POSITIONS: Record<Position, string> = { hb: "Head bar", br: "Bar", rn: "Runner/Dapur", hp: "Head bar (pengganti)", ks: "Kasir" };
export const SHIFTS: Record<Shift, string> = { pg: "Pagi", sr: "Sore" };

export const TIME = { openBefore: 30, lateAfter: 15, switchAt: hm(14, 30), morningLock: hm(16), eveningLock: hm(25) };

/** Alasan belum/tidak bisa absen dengan jam kerja ini. Kosong = bisa. */
export function checkInBlock(job: JobHour, min: number): string {
  const opens = JOB_HOURS[job].start - TIME.openBefore;
  if (min < opens) return `Dibuka jam ${hhmm(opens)}`;
  if (min >= (job === "sr" ? TIME.eveningLock : TIME.morningLock)) return "Sudah ditutup";
  return "";
}
export const isLate = (job: JobHour, min: number) => min > JOB_HOURS[job].start + TIME.lateAfter;

export type Period = { jobHour: JobHour; clockIn: Date; clockOut: Date | null; bizDate: string; extend: "none" | "pending" | "ok" | "rejected" };

/** Shift operasional yang dijalani satu masa kerja. Middle pindah ke sore jam 14.30. */
export function shiftsOf(p: Period, now: Date): Shift[] {
  if (p.jobHour === "sr") return ["sr"];
  if (p.jobHour === "pg") return p.extend === "ok" ? ["pg", "sr"] : ["pg"];
  const out: Shift[] = [];
  if (minOn(p.bizDate, p.clockIn) < JOB_HOURS.sr.start) out.push("pg");
  if (minOn(p.bizDate, p.clockOut ?? now) >= TIME.switchAt) out.push("sr");
  return out;
}
export const workMinutes = (p: Pick<Period, "bizDate" | "clockIn" | "clockOut">) =>
  p.clockOut ? minOn(p.bizDate, p.clockOut) - minOn(p.bizDate, p.clockIn) : null;

export const AREAS: Record<string, string> = { bar: "Bar", gst: "Guest area", km: "Kamar mandi", dpr: "Dapur", hlm: "Halaman", ksr: "Kasir", hd: "Umum: Head", pri: "Pribadi", all: "Rutin harian" };
export const STAGES: Record<Stage, { label: string; shifts: Shift[] }> = {
  op: { label: "Opening", shifts: ["pg"] },
  cp: { label: "Closing pagi", shifts: ["pg"] },
  sw: { label: "Switch", shifts: ["sr"] },
  cl: { label: "Closing", shifts: ["sr"] },
  ru: { label: "Rutin", shifts: ["pg", "sr"] },
  pri: { label: "Tugas pribadi", shifts: ["pg", "sr"] },
  bk: { label: "Buka kasir", shifts: ["pg", "sr"] },
  tk: { label: "Tutup kasir", shifts: ["pg", "sr"] },
};

/** Jam dibuka dan batas kirim tiap tahap. Admin bisa mengubahnya; ini nilai awalnya. */
export type Window = { start: number; due: number };
export const DEFAULT_TIMES = {
  op: { start: hm(5, 30), due: hm(7, 15) },
  cp: { start: hm(12), due: hm(15, 30) },
  sw: { start: hm(14, 30), due: hm(16, 30) },
  cl: { start: hm(20), due: hm(25) },
  bk_pg: { start: hm(5, 30), due: hm(7, 15) },
  tk_pg: { start: hm(14, 30), due: hm(15, 30) },
  bk_sr: { start: hm(14, 30), due: hm(15, 30) },
  tk_sr: { start: hm(21), due: hm(25) },
};
export type TimeKey = keyof typeof DEFAULT_TIMES;
export type Times = Record<TimeKey, Window>;
export const TIME_KEYS = Object.keys(DEFAULT_TIMES) as TimeKey[];
/** Shift pemilik jam ini, untuk batas paling akhirnya. */
export const shiftOfTime = (k: TimeKey): Shift => (k === "op" || k === "cp" || k.endsWith("_pg") ? "pg" : "sr");
export const lockOf = (shift: Shift) => (shift === "pg" ? TIME.morningLock : TIME.eveningLock);

export function windowOf(stage: Stage, shift: Shift, times: Times): { start: number; due: number | null } {
  if (stage === "ru" || stage === "pri") return { start: 0, due: null };
  return times[(stage === "bk" || stage === "tk" ? `${stage}_${shift}` : stage) as TimeKey];
}
/** Tahap yang sedang berjalan, dipakai sebagai tampilan awal. */
export function currentStage(shift: Shift, min: number, times: Times, area = ""): Stage {
  if (area === "ksr") return min < windowOf("tk", shift, times).start ? "bk" : "tk";
  if (shift === "pg") return min < times.cp.start ? "op" : "cp";
  return min < times.cl.start ? "sw" : "cl";
}
export const isShiftLocked = (shift: Shift, min: number) => min >= lockOf(shift);

/** Jarak dua titik dalam meter (haversine). */
export function distance(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const r = (d: number) => (d * Math.PI) / 180;
  const h = Math.sin(r(b.lat - a.lat) / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(r(b.lng - a.lng) / 2) ** 2;
  return Math.round(2 * 6_371_000 * Math.asin(Math.sqrt(h)));
}
