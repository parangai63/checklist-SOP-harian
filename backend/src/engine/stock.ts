// Hitungan stok prepare dan stok supplier. Fungsi murni.

export type Item = { id: string; name: string; unit: string; minimum: number; kind: string };
export type Need = { id: string; name: string; unit: string; kind: string; have: number; minimum: number; short: number };
export type Quantities = Record<string, number>;

/**
 * Perkiraan stok sekarang = hitungan closing terakhir + yang dibuat - yang dibuang sesudahnya.
 * Masuk daftar kalau di bawah minimum, atau habis untuk bahan tanpa minimum.
 * Bahan yang belum pernah dihitung tidak ditebak.
 */
export function stockNeeds(items: Item[], counted: Quantities, made: Quantities = {}): Need[] {
  return items
    .filter((i) => counted[i.id] !== undefined)
    .map((i) => {
      const have = Math.max(0, counted[i.id] + (made[i.id] ?? 0));
      return { id: i.id, name: i.name, unit: i.unit, kind: i.kind, have, minimum: i.minimum, short: Math.max(0, i.minimum - have) };
    })
    .filter((n) => n.short > 0 || n.have === 0)
    .sort((a, b) => Number(b.have === 0) - Number(a.have === 0) || b.short - a.short || a.name.localeCompare(b.name));
}

export type EntryType = "in" | "return" | "count";
export type Entry = { type: EntryType; at: Date; bizDate: string; quantities: Quantities };
const ORDER: Record<EntryType, number> = { in: 0, return: 1, count: 2 };
/** Urut waktu. Pada menit yang sama, barang masuk dan return dianggap terjadi sebelum dihitung. */
export const sortEntries = <T extends Entry>(l: T[]) => [...l].sort((a, b) => a.at.getTime() - b.at.getTime() || ORDER[a.type] - ORDER[b.type]);
const add = (to: Quantities, q: Quantities, sign: number) => {
  for (const [k, v] of Object.entries(q)) to[k] = (to[k] ?? 0) + sign * v;
};
export const sum = (q: Quantities) => Object.values(q).reduce((n, v) => n + v, 0);

/** Stok sekarang: hitungan terakhir + restok sesudahnya - return sesudahnya. null kalau belum pernah dihitung. */
export function supplyNow<T extends Entry>(entries: T[]): { quantities: Quantities; total: number; counted: T } | null {
  const l = sortEntries(entries);
  const at = l.map((e) => e.type).lastIndexOf("count");
  if (at < 0) return null;
  const q: Quantities = { ...l[at].quantities };
  for (const e of l.slice(at + 1)) add(q, e.quantities, e.type === "in" ? 1 : -1);
  for (const k of Object.keys(q)) q[k] = Math.max(0, q[k]);
  return { quantities: q, total: sum(q), counted: l[at] };
}

export type SoldLine = { in: number; returned: number; sold: number };
/**
 * Terjual di antara dua hitungan berurutan = hitungan awal + masuk - return - hitungan akhir.
 * Dihitung untuk pasangan yang hitungan akhirnya jatuh di rentang tanggal. Hasil negatif berarti ada
 * restok atau return yang belum dicatat: dilaporkan, tidak dianggap terjual.
 */
export function soldBetween(entries: Entry[], from: string, to: string) {
  const lines: Record<string, SoldLine> = {};
  const line = (k: string) => (lines[k] ??= { in: 0, returned: 0, sold: 0 });
  const mismatches: { bizDate: string; item: string; extra: number }[] = [];
  let pairs = 0;
  let start: Quantities | null = null;
  for (const e of sortEntries(entries)) {
    const inside = e.bizDate >= from && e.bizDate <= to;
    if (e.type !== "count") {
      if (inside) for (const [k, v] of Object.entries(e.quantities)) line(k)[e.type === "in" ? "in" : "returned"] += v;
      if (start) add(start, e.quantities, e.type === "in" ? 1 : -1);
      continue;
    }
    if (start && inside) {
      pairs++;
      for (const k of new Set([...Object.keys(start), ...Object.keys(e.quantities)])) {
        const n = (start[k] ?? 0) - (e.quantities[k] ?? 0);
        if (n < 0) mismatches.push({ bizDate: e.bizDate, item: k, extra: -n });
        else line(k).sold += n;
      }
    }
    start = { ...e.quantities };
  }
  return { lines, mismatches, pairs };
}
