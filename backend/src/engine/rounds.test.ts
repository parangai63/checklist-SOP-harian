import { describe, expect, it } from "vitest";
import { restBlock, shiftOfMinute, slotStatus } from "./rounds";

describe("cek keliling dan istirahat", () => {
  it("status jadwal di tiap batas", () => {
    const c = { onTime: 30, until: 60 };
    expect([539, 540, 570, 571, 600, 601].map((m) => slotStatus(540, m, c))).toEqual(["soon", "open", "open", "late", "late", "missed"]);
    expect([14 * 60 + 59, 15 * 60, 25 * 60].map(shiftOfMinute)).toEqual(["pg", "sr", "sr"]);
  });

  it("istirahat: sekali, setelah dibuka, dan bar tidak kosong", () => {
    const p = { atBar: true, taken: false, guards: 1, now: 1260, opens: 1260, opensText: "21.00" };
    expect(restBlock(p)).toBe("");
    expect(restBlock({ ...p, taken: true })).toContain("sudah dipakai");
    expect(restBlock({ ...p, now: 1259 })).toContain("21.00");
    expect(restBlock({ ...p, guards: 0 })).toContain("menjaga bar");
    expect(restBlock({ ...p, guards: 0, atBar: false })).toBe("");
  });
});
