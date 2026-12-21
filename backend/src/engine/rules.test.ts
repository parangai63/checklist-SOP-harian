import { describe, expect, it } from "vitest";
import { DEFAULT_TIMES, addDays, atMin, bizDate, checkInBlock, currentStage, distance, hhmm, isDate, isLate, minOn, parseBizTime, shiftsOf, workMinutes, type Period } from "./rules";

const wib = (s: string) => new Date(`${s}:00+07:00`);
const D = "2026-12-17";
const p = (o: Partial<Period>): Period => ({ jobHour: "pg", bizDate: D, clockIn: wib(`${D}T06:00`), clockOut: null, extend: "none", ...o });

describe("hari kerja", () => {
  it("berganti jam 03.00, bukan tengah malam", () => {
    expect(bizDate(wib("2026-12-18T02:59"))).toBe(D);
    expect(bizDate(wib("2026-12-18T03:00"))).toBe("2026-12-18");
    expect(bizDate(wib("2027-01-01T01:00"))).toBe("2026-12-31");
    expect(minOn(D, wib("2026-12-18T01:00"))).toBe(1500);
    expect(hhmm(1500)).toBe("01.00");
    expect(atMin(D, 1500)).toEqual(wib("2026-12-18T01:00"));
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
  });
  it("jam isian sebelum 03.00 dihitung lewat tengah malam", () => {
    expect(parseBizTime("00:30")).toBe(1470);
    expect(parseBizTime("16:00")).toBe(960);
    for (const v of ["24:00", "9:00", "", null, "12:60"]) expect(parseBizTime(v)).toBeNull();
    expect(isDate("2026-02-30")).toBe(false);
  });
});

describe("absen", () => {
  it("dibuka 30 menit sebelum jam masuk dan ditutup saat shift dikunci", () => {
    expect(checkInBlock("pg", 329)).toBe("Dibuka jam 05.30");
    expect(checkInBlock("pg", 330)).toBe("");
    expect(checkInBlock("pg", 960)).toBe("Sudah ditutup");
    expect(checkInBlock("sr", 869)).toBe("Dibuka jam 14.30");
    expect(checkInBlock("sr", 1499)).toBe("");
  });
  it("telat baru setelah lewat 15 menit", () => {
    expect(isLate("pg", 375)).toBe(false);
    expect(isLate("pg", 376)).toBe(true);
  });
  it("middle pindah ke sore jam 14.30, pagi hanya kalau lanjut disetujui", () => {
    const mid = p({ jobHour: "m1", clockIn: wib(`${D}T09:00`) });
    expect(shiftsOf(mid, wib(`${D}T14:29`))).toEqual(["pg"]);
    expect(shiftsOf(mid, wib(`${D}T14:30`))).toEqual(["pg", "sr"]);
    expect(shiftsOf({ ...mid, clockOut: wib(`${D}T14:00`) }, wib(`${D}T20:00`))).toEqual(["pg"]);
    expect(shiftsOf(p({ jobHour: "m2", clockIn: wib(`${D}T15:10`) }), wib(`${D}T15:20`))).toEqual(["sr"]);
    expect(shiftsOf(p({ extend: "pending" }), wib(`${D}T15:20`))).toEqual(["pg"]);
    expect(shiftsOf(p({ extend: "ok" }), wib(`${D}T15:20`))).toEqual(["pg", "sr"]);
  });
  it("jam kerja lewat tengah malam tetap benar", () => {
    expect(workMinutes({ bizDate: D, clockIn: wib(`${D}T15:00`), clockOut: wib("2026-12-18T00:40") })).toBe(580);
    expect(workMinutes({ bizDate: D, clockIn: wib(`${D}T15:00`), clockOut: null })).toBeNull();
  });
  it("jarak lokasi", () => {
    expect(distance({ lat: -7.79, lng: 110.36 }, { lat: -7.79, lng: 110.36 })).toBe(0);
    expect(distance({ lat: -7.79, lng: 110.36 }, { lat: -7.791, lng: 110.36 })).toBeCloseTo(111, -1);
  });
});

it("tahap berjalan mengikuti jam", () => {
  const s = (shift: "pg" | "sr", min: number, area?: string) => currentStage(shift, min, DEFAULT_TIMES, area);
  expect([s("pg", 400), s("pg", 720), s("sr", 900), s("sr", 1200)]).toEqual(["op", "cp", "sw", "cl"]);
  expect([s("pg", 869, "ksr"), s("pg", 870, "ksr"), s("sr", 1200, "ksr"), s("sr", 1260, "ksr")]).toEqual(["bk", "tk", "bk", "tk"]);
});
