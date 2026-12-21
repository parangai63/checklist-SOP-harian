import { describe, expect, it } from "vitest";
import { birthdayIn, cleanPhone, isHighlighted, maskPhone } from "./event";
import { docDiff, emptyBody, isAdvanced, pickOfDay, readBody } from "./doc";
import { cycleMonth, cycleOf, isFrequent, percent, rangeOf } from "./raport";

it("sering berarti 3 hari berbeda dalam 7 hari", () => {
  expect(isFrequent(["2026-12-01", "2026-12-04", "2026-12-07"])).toBe(true);
  expect(isFrequent(["2026-12-01", "2026-12-04", "2026-12-08"])).toBe(false);
  expect(isFrequent(["2026-12-01", "2026-12-01", "2026-12-01"])).toBe(false);
  expect(isFrequent(["2026-12-20", "2026-11-28", "2026-12-18", "2026-12-16"])).toBe(true);
});

it("kartu proses: pilihan asing dibuang, hanya untuk beans, perubahannya terbaca", () => {
  const process = { bp: "honey", fs: "toString", og: "?", tv: " 48 jam ", sd: "kemarin" };
  const b = readBody({ process }, "bean");
  expect(b.process).toEqual({ bp: "honey", og: "?", tv: "48 jam" });
  expect(readBody({ process }, "sop").process).toBeUndefined();
  const v = (body: typeof b) => ({ title: "A", group: "", body });
  expect(docDiff(v(emptyBody()), v(b))).toBe("Proses dasar: - menjadi Honey; Oksigen: - menjadi Belum diketahui; Waktu dan suhu fermentasi: - menjadi 48 jam");
});

it("materi lanjutan dan materi harian", () => {
  expect(["Level 1: dasar", "Level 2: proses", "level 3", "Kamus"].map(isAdvanced)).toEqual([false, true, true, false]);
  expect(pickOfDay([], "2026-12-17")).toBeUndefined();
  expect(new Set(["2026-12-17", "2026-12-18", "2026-12-19"].map((d) => pickOfDay(["a", "b", "c"], d))).size).toBe(3);
});

describe("rentang raport", () => {
  it("minggu dimulai Senin, bulan sampai tanggal terakhir", () => {
    expect(rangeOf("d", "2026-12-17")).toEqual({ from: "2026-12-17", to: "2026-12-17" });
    expect(rangeOf("w", "2026-12-17")).toEqual({ from: "2026-12-14", to: "2026-12-20" });
    expect(rangeOf("w", "2026-12-20")).toEqual({ from: "2026-12-14", to: "2026-12-20" });
    expect(rangeOf("m", "2027-02-10")).toEqual({ from: "2027-02-01", to: "2027-02-28" });
    expect(percent(1, 0)).toBeNull();
  });
  it("siklus 29 sampai 28, termasuk Februari dan pergantian tahun", () => {
    expect(cycleOf("2026-12")).toEqual({ from: "2026-11-29", to: "2026-12-28" });
    expect(cycleOf("2027-01")).toEqual({ from: "2026-12-29", to: "2027-01-28" });
    expect(cycleOf("2027-03")).toEqual({ from: "2027-03-01", to: "2027-03-28" });
    expect(cycleOf("2028-03")).toEqual({ from: "2028-02-29", to: "2028-03-28" });
    expect([cycleMonth("2026-12-28"), cycleMonth("2026-12-29"), cycleMonth("2026-12-31")]).toEqual(["2026-12", "2027-01", "2027-01"]);
  });
});

describe("pengumuman dan pelanggan", () => {
  const e = (kind: string, date: string, o = {}) => ({ kind, date, important: false, doneAt: null, ...o });
  it("sorotan mengikuti jenisnya", () => {
    const T = "2026-12-17";
    expect(isHighlighted(e("ev", "2026-12-18"), T)).toBe(true);
    expect(isHighlighted(e("ev", "2026-12-19"), T)).toBe(false);
    expect(isHighlighted(e("ev", "2026-12-20", { important: true }), T)).toBe(true);
    expect(isHighlighted(e("ev", "2026-12-16"), T)).toBe(false);
    expect(isHighlighted(e("tk", "2026-12-01"), T)).toBe(true);
    expect(isHighlighted(e("tk", "2026-12-01", { doneAt: new Date() }), T)).toBe(false);
    expect(isHighlighted(e("an", "2026-12-15"), T)).toBe(true);
    expect(isHighlighted(e("an", "2026-12-14"), T)).toBe(false);
  });
  it("nomor HP dan ulang tahun", () => {
    expect(cleanPhone("+62 812-3456-7890")).toBe("081234567890");
    expect(cleanPhone("12345")).toBe("");
    expect(maskPhone("081234567890")).toBe("0812xxxx890");
    expect(birthdayIn("12-17", "2026-12-17")).toBe(0);
    expect(birthdayIn("01-01", "2026-12-30")).toBe(2);
    expect(birthdayIn("", "2026-12-30")).toBeNull();
  });
});
