import type { Attendance, Point, Run } from "./api";
import type { Tone } from "./components/ui";

/** null kalau izin ditolak, GPS mati, atau halaman tidak memakai HTTPS. Absen tetap bisa, dengan konfirmasi head. */
export function readLocation(): Promise<Point | null> {
  return new Promise((resolve) => {
    if (!("geolocation" in navigator)) return resolve(null);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => resolve({ lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy }),
      () => resolve(null),
      { enableHighAccuracy: true, timeout: 12_000, maximumAge: 0 },
    );
  });
}

export const RUN_STATUS: Record<Run["status"], { label: string; tone: Tone }> = {
  working: { label: "Dikerjakan", tone: "plain" },
  submitted: { label: "Menunggu approval", tone: "wait" },
  approved: { label: "Disetujui", tone: "ok" },
  returned: { label: "Dikembalikan", tone: "bad" },
};

const CHECK: Record<string, string> = {
  kedai: "dari perangkat kedai",
  gps: "di kedai",
  jauh: "jauh dari kedai",
  tidak_teliti: "dengan lokasi kurang teliti",
  tanpa_lokasi: "tanpa lokasi",
  tanpa_titik: "sebelum titik kedai diatur",
};
const meter = (m: number) => (m >= 1000 ? `${(m / 1000).toFixed(1).replace(".", ",")} km` : `${m} m`);
const one = (label: string, check: string | null, meters: number | null) =>
  check ? `${label} ${CHECK[check] ?? check}${meters !== null ? ` (${meter(meters)})` : ""}` : "";
export const presenceText = (a: Attendance) => [one("Masuk", a.inCheck, a.inMeters), one("keluar", a.outCheck, a.outMeters)].filter(Boolean).join(", ");

/** Menyimpan berkas ke folder unduhan. */
export function saveFile(file: Blob, name: string) {
  const url = URL.createObjectURL(file);
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export const STAGE_LABEL: Record<string, string> = {
  op: "Opening", cp: "Closing pagi", sw: "Switch", cl: "Closing", ru: "Rutin head", bk: "Buka kasir", tk: "Tutup kasir",
};
/** Menit hari kerja menjadi nilai input jam. */
export const hm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;

export const AREA_LABEL: Record<string, string> = {
  bar: "Bar", gst: "Guest area", km: "Kamar mandi", dpr: "Dapur", hlm: "Halaman", hd: "Umum: Head", ksr: "Kasir", pri: "Pribadi", kal: "Kalibrasi", kop: "Kopi",
};
