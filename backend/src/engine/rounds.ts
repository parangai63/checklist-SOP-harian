// Cek keliling, refill, dan istirahat: nilai bawaan dari app lama dan status jadwal. Fungsi murni.

import { JOB_HOURS, type Shift } from "./rules";

export type AreaConfig = { times: number[]; perShift: number; issues: string[]; refill: string[] };
export type RoundConfig = { version: number; onTime: number; until: number; rest: { opens: number; minutes: number }; areas: Record<string, AreaConfig> };

export const ROUND_AREAS = ["bar", "gst", "km", "dpr", "hlm"];
const h = (...hours: number[]) => hours.map((x) => x * 60);

/** `times`: jadwal tetap, diisi siapa saja yang bertugas. `perShift`: cek bebas waktu, khusus head. */
export const DEFAULT_ROUNDS: RoundConfig = {
  version: 0, onTime: 30, until: 60, rest: { opens: 21 * 60, minutes: 20 },
  areas: {
    bar: { times: [], perShift: 2, issues: ["Set up belum kembali ke spot", "Meja bar belum dilap atau noda bandel", "Timbangan belum clear", "Area espresso masih ada bubuk atau noda", "Alat menumpuk", "Bahan berubah bau atau warna"], refill: ["Cup dan tutup", "Sedotan bar", "Lap bersih", "Tissue bar", "Sarung tangan"] },
    gst: { times: h(9, 11, 17, 20), perShift: 0, issues: ["Noda meja", "Meja belum dilap", "Remah di bawah meja", "Set up tidak sesuai", "Sampah penuh", "Gelas atau piring kosong menumpuk"], refill: ["Tissue meja", "Sedotan", "Gula sachet", "Sendok dan garpu"] },
    km: { times: h(9, 11, 17, 20), perShift: 0, issues: ["Kotor", "Basah atau licin", "Tissue habis", "Sabun habis", "Bau tidak enak", "Lampu mati"], refill: ["Sabun cuci tangan", "Tissue toilet", "Tissue pengering tangan", "Pengharum ruangan", "Kantong sampah"] },
    dpr: { times: h(11, 20), perShift: 0, issues: ["Lantai kotor", "Alat menumpuk", "Sampah penuh", "Bahan tidak tersimpan rapi"], refill: ["Sabun cuci piring", "Spons", "Tissue dapur", "Sarung tangan dapur", "Kantong sampah"] },
    hlm: { times: h(11), perShift: 0, issues: ["Sampah", "Daun atau kotoran", "Meja dan kursi berantakan", "Lampu mati"], refill: [] },
  },
};

export const shiftOfMinute = (min: number): Shift => (min < JOB_HOURS.sr.start ? "pg" : "sr");

export type SlotStatus = "soon" | "open" | "late" | "missed";
/** open = tepat waktu, late = masih bisa diisi siapa saja tapi terlambat, missed = tinggal head yang bisa mengisi susulan. */
export function slotStatus(slot: number, now: number, c: Pick<RoundConfig, "onTime" | "until">): SlotStatus {
  if (now < slot) return "soon";
  if (now <= slot + c.onTime) return "open";
  return now <= slot + c.until ? "late" : "missed";
}

/** Alasan tidak bisa mulai istirahat. Kosong = boleh. `guards`: orang bar lain yang sedang bertugas dan tidak istirahat. */
export function restBlock(p: { atBar: boolean; taken: boolean; guards: number; now: number; opens: number; opensText: string }) {
  if (p.taken) return "Jatah istirahat di shift ini sudah dipakai.";
  if (p.now < p.opens) return `Istirahat dibuka jam ${p.opensText}.`;
  if (p.atBar && p.guards < 1) return "Harus ada 1 orang yang menjaga bar. Tunggu rekan bar selesai istirahat.";
  return "";
}
