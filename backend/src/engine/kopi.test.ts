import { describe, expect, it } from "vitest";
import { EMPTY, calState, ratio, readRecipe, recipeDiff, recipeMissing, recipeText } from "./coffee";
import { addMonths, dues, maintState, repeatText, type Schedule } from "./maintenance";
import { docDiff, emptyBody, readBody } from "./doc";

describe("kalibrasi", () => {
  const r = { ...EMPTY, grind: 14, dose: 18, yield: 36.5, time: "27" };
  it("isian, rasio, dan perubahan", () => {
    expect(readRecipe({ grind: 14, dose: 18, yield: 36.5, time: "27" })).toEqual(r);
    expect(readRecipe({ dose: -1 })).toBeNull();
    expect(readRecipe({ dose: "18" })).toBeNull();
    expect(readRecipe({ time: "tiga" })).toBeNull();
    expect(readRecipe({ time: "3:05" })?.time).toBe("3.05");
    expect(recipeMissing("esp", { ...r, time: "" })).toEqual(["waktu ekstraksi"]);
    expect(recipeMissing("fil", r)).toEqual(["air total"]);
    expect(ratio("esp", r)).toBe("1 : 2");
    expect(recipeText("esp", r)).toBe("grinder 14, 18 g jadi 36,5 g, 27 detik");
    expect(recipeDiff({ ...r, grind: 13.5 }, r)).toEqual(["Grinder 14 menjadi 13,5"]);
  });
  it("status: satu catatan rasa mengalahkan persetujuan", () => {
    const c = (ok: boolean) => ({ staffId: "x", name: "x", ok, note: "", at: "" });
    expect(calState(null)).toBe("new");
    expect(calState({ mode: "new", confirms: [], skippedBy: null })).toBe("waiting");
    expect(calState({ mode: "new", confirms: [c(true), c(false)], skippedBy: null })).toBe("noted");
    expect(calState({ mode: "new", confirms: [], skippedBy: "a" })).toBe("skipped");
  });
});

describe("jadwal maintenance", () => {
  const s = (o: Partial<Schedule>): Schedule => ({ every: 1, unit: "m", firstDue: "2026-01-31", weekday: null, window: 0, since: "2026-01-01", ...o });
  it("bulanan mengikuti panjang bulan dan hari tertentu", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2026-11-30", 3)).toBe("2027-02-28");
    expect(dues(s({}), "2026-02-01", "2026-04-30")).toEqual(["2026-02-28", "2026-03-31", "2026-04-30"]);
    expect(dues(s({ firstDue: "2026-12-13", weekday: 0 }), "2027-01-01", "2027-02-28")).toEqual(["2027-01-17", "2027-02-14"]);
    expect(dues(s({ every: 3, unit: "d", firstDue: "2026-12-05", since: "2026-12-06" }), "2026-12-01", "2026-12-12")).toEqual(["2026-12-08", "2026-12-11"]);
  });
  it("jadwal jauh ke depan tetap ketemu, dan sekali saja selesai selamanya", () => {
    expect(dues(s({ every: 1, unit: "d", firstDue: "2020-01-01", since: "2020-01-01" }), "2026-12-17", "2026-12-18")).toEqual(["2026-12-17", "2026-12-18"]);
    const once = s({ every: 0, unit: "", firstDue: "2026-12-10" });
    expect(maintState(once, [], "2026-12-16").current).toMatchObject({ due: "2026-12-10", state: "due" });
    expect(maintState(once, [], "2026-12-17").current?.state).toBe("late");
    expect(maintState(once, [{ due: "2026-12-10", date: "2026-12-12" }], "2026-12-18")).toEqual({ current: null, missed: 0, last: "2026-12-12" });
  });
  it("terlewat, tertunda, dan berikutnya", () => {
    const w = s({ every: 7, unit: "d", firstDue: "2026-12-02", since: "2026-12-02" });
    expect(maintState(w, [], "2026-12-17")).toMatchObject({ current: { due: "2026-12-16", state: "due", age: 1 }, missed: 2 });
    expect(maintState(w, [{ due: "2026-12-09", date: "2026-12-10" }], "2026-12-17")).toMatchObject({ current: { due: "2026-12-16" }, missed: 0 });
    expect(maintState(w, [{ due: "2026-12-16", date: "2026-12-16" }], "2026-12-17")).toMatchObject({ current: { due: "2026-12-23", state: "next", age: -6 }, missed: 0, last: "2026-12-16" });
    expect([repeatText(w), repeatText(s({ weekday: 0 })), repeatText(s({ every: 45, unit: "d" }))]).toEqual(["Tiap minggu", "Tiap bulan, hari Minggu", "Tiap 45 hari"]);
  });
});

describe("dokumen", () => {
  it("membersihkan isian dan merangkum perubahan", () => {
    const a = readBody({ ingredients: [{ name: " Madu ", qty: "30", unit: "ml" }, { name: "", qty: "1" }], sections: [{ title: "Langkah", items: [{ text: "Aduk" }, { text: " " }] }, { title: "Kosong", items: [] }] });
    expect(a).toEqual({ ...emptyBody(), ingredients: [{ name: "Madu", qty: "30", unit: "ml" }], sections: [{ title: "Langkah", items: [{ text: "Aduk", hint: "" }] }] });
    const b = { ...a, ingredients: [{ name: "Madu", qty: "40", unit: "ml" }, { name: "Air", qty: "1", unit: "l" }], note: "x" };
    expect(docDiff({ title: "A", group: "G", body: a }, { title: "A", group: "G", body: b })).toBe("Madu: 30 ml menjadi 40 ml; Bahan baru: Air 1 l; Catatan diubah");
    expect(docDiff({ title: "A", group: "G", body: a }, { title: "A", group: "G", body: a })).toBe("");
  });
});
