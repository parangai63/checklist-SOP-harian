// Hitungan dan kelengkapan buka dan tutup kasir. Fungsi murni.

export const DEFAULT_FLOAT = 500_000;

export type Purchase = { name: string; amount: number };
export type CashForm = {
  float: number; counted: number | null; tunai: number | null; edc: number | null; qris: number | null; compliment: number | null; tagihan: number | null;
  purchases: Purchase[]; supplies: Record<string, number>; change: string | null; battery: string | null; note: string;
};

/**
 * Buka kasir: selisih = kas fisik dikurangi modal.
 * Tutup kasir: setoran = kas fisik dikurangi modal; selisih = setoran dikurangi (tunai dikurangi pembelian).
 * null kalau angka yang dibutuhkan belum lengkap.
 */
export function cashDiff(stage: string, c: CashForm): number | null {
  if (c.counted === null) return null;
  if (stage === "bk") return c.counted - c.float;
  if (c.tunai === null) return null;
  return c.counted - c.float - (c.tunai - c.purchases.reduce((n, p) => n + p.amount, 0));
}

/** `supplyIds`: jenis barang titipan yang sisanya wajib dihitung saat tutup kasir. */
export function cashMissing(stage: string, c: CashForm | null, supplyIds: string[]): string[] {
  if (!c) return ["isian kasir"];
  const out: string[] = [];
  const need = (ok: boolean, label: string) => void (ok || out.push(label));
  need(c.counted !== null, "kas fisik di laci");
  if (stage === "tk") {
    need(c.tunai !== null, "total tunai");
    need(c.edc !== null, "total EDC");
    need(c.qris !== null, "total QRIS");
    const left = supplyIds.filter((id) => c.supplies[id] === undefined).length;
    need(!left, `sisa ${left} jenis barang titipan (isi 0 kalau habis)`);
  } else need(!!c.battery, "kondisi baterai");
  need(!!c.change, "pecahan kembalian");
  need(!cashDiff(stage, c) || !!c.note, "catatan alasan selisih");
  return out;
}
