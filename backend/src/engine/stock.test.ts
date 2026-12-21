import { describe, expect, it } from "vitest";
import { soldBetween, stockNeeds, supplyNow, type Entry, type EntryType, type Quantities } from "./stock";

const item = (id: string, minimum: number) => ({ id, name: id, unit: "batch", minimum, kind: "prepare" });
const e = (type: EntryType, bizDate: string, hour: string, quantities: Quantities): Entry => ({ type, bizDate, at: new Date(`${bizDate}T${hour}:00+07:00`), quantities });

describe("perlu dibuat", () => {
  it("di bawah minimum atau habis, dikurangi yang sudah dibuat", () => {
    const items = [item("a", 3), item("b", 3), item("c", 0), item("d", 0), item("baru", 5)];
    const counted = { a: 1, b: 3, c: 0, d: 2 };
    expect(stockNeeds(items, counted).map((n) => [n.id, n.have, n.short])).toEqual([["c", 0, 0], ["a", 1, 2]]);
    expect(stockNeeds(items, counted, { a: 2, c: 1 })).toEqual([]);
  });
});

describe("stok supplier", () => {
  const log = [
    e("count", "2026-12-14", "23:00", { x: 5, y: 2 }),
    e("in", "2026-12-15", "09:00", { x: 10 }),
    e("return", "2026-12-15", "10:00", { y: 1 }),
    e("count", "2026-12-15", "23:00", { x: 8, y: 1 }),
    e("in", "2026-12-16", "09:00", { x: 4 }),
  ];
  it("stok sekarang dihitung dari hitungan terakhir", () => {
    expect(supplyNow(log)).toMatchObject({ quantities: { x: 12, y: 1 }, total: 13 });
    expect(supplyNow([log[1]])).toBeNull();
    expect(supplyNow([...log, e("return", "2026-12-16", "10:00", { y: 5 })])!.quantities.y).toBe(0);
  });
  it("terjual di antara dua hitungan, urutan catatan tidak berpengaruh", () => {
    const r = soldBetween([...log].reverse(), "2026-12-15", "2026-12-16");
    expect(r).toEqual({ lines: { x: { in: 14, returned: 0, sold: 7 }, y: { in: 0, returned: 1, sold: 0 } }, mismatches: [], pairs: 1 });
  });
  it("hitungan yang tidak cocok dilaporkan, bukan dianggap terjual", () => {
    const r = soldBetween([log[0], e("count", "2026-12-15", "23:00", { x: 9, y: 0 })], "2026-12-15", "2026-12-15");
    expect(r.mismatches).toEqual([{ bizDate: "2026-12-15", item: "x", extra: 4 }]);
    expect(r.lines).toEqual({ y: { in: 0, returned: 0, sold: 2 } });
  });
  it("restok pada menit yang sama dengan hitungan dianggap sudah masuk", () => {
    expect(supplyNow([e("count", "2026-12-14", "09:00", { x: 3 }), e("in", "2026-12-14", "09:00", { x: 3 })])!.total).toBe(3);
  });
});
