// Aturan laporan harian: jenis, alasan waste, dan pemakaian beans.

export const REPORT_TYPES = { bl: "Belanja", rs: "Barang rusak", kd: "Kendala", ws: "Waste" } as const;
export type ReportType = keyof typeof REPORT_TYPES;

export const WASTE_KINDS = { ke: "Kalibrasi espresso", kf: "Kalibrasi filter", wm: "Waste menu", wp: "Waste prepare" } as const;
export type WasteKind = keyof typeof WASTE_KINDS;
export const WASTE_REASONS: Record<string, string> = { tumpah: "Tumpah", salah: "Salah buat", exp: "Kedaluwarsa", tester: "Tester", gosong: "Gosong" };

/** Dose 18 sampai 19,5 gram dibulatkan ke atas, sama seperti app lama. */
export const GRAM_PER_SHOT = 20;

/** Gram beans yang terpakai. Espresso dihitung dari pull shot, filter dari dose. */
export const beanGrams = (kind: string, qty: number) => (kind === "ke" ? qty * GRAM_PER_SHOT : kind === "kf" ? qty : 0);

export const number = (n: number) => String(Math.round(n * 10) / 10).replace(".", ",");

export function wasteText(kind: string, qty: number, unit: string) {
  if (kind === "ke") return `${qty} pull shot (sekitar ${beanGrams(kind, qty)} g)`;
  return `${kind === "kf" ? "dose " : ""}${number(qty)} ${unit}`;
}
