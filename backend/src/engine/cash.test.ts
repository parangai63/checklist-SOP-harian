import { describe, expect, it } from "vitest";
import { cashDiff, cashMissing as missing, type CashForm } from "./cash";

const SUPPLY_IDS = ["croissant", "tiramisu"];
const cashMissing = (stage: string, c: CashForm | null) => missing(stage, c, SUPPLY_IDS);

const full: CashForm = {
  float: 500_000, counted: 1_230_000, tunai: 750_000, edc: 0, qris: 0, compliment: null, tagihan: null, purchases: [{ name: "Es batu", amount: 20_000 }],
  supplies: Object.fromEntries(SUPPLY_IDS.map((id) => [id, 0])), change: "ok", battery: null, note: "",
};

describe("kasir", () => {
  it("selisih tutup kasir memperhitungkan modal dan pembelian", () => {
    expect(cashDiff("tk", full)).toBe(0);
    expect(cashDiff("tk", { ...full, counted: 1_210_000 })).toBe(-20_000);
    expect(cashDiff("tk", { ...full, purchases: [] })).toBe(-20_000);
    expect(cashDiff("tk", { ...full, tunai: null })).toBeNull();
  });
  it("buka kasir dibandingkan dengan modal", () => {
    expect(cashDiff("bk", { ...full, counted: 500_000 })).toBe(0);
    expect(cashDiff("bk", { ...full, counted: 450_000 })).toBe(-50_000);
  });
  it("selisih wajib bercatatan, nol dianggap terisi", () => {
    expect(cashMissing("tk", full)).toEqual([]);
    expect(cashMissing("tk", { ...full, counted: 1_210_000 })).toEqual(["catatan alasan selisih"]);
    expect(cashMissing("tk", { ...full, counted: 1_210_000, note: "Kembalian kurang" })).toEqual([]);
    expect(cashMissing("tk", { ...full, supplies: {}, edc: null })).toEqual(["total EDC", "sisa 2 jenis barang titipan (isi 0 kalau habis)"]);
    expect(cashMissing("bk", { ...full, counted: 500_000 })).toEqual(["kondisi baterai"]);
    expect(cashMissing("tk", null)).toEqual(["isian kasir"]);
  });
});
