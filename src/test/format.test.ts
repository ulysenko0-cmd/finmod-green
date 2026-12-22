import { describe, expect, it } from "vitest";
import { fmtKg, fmtMln, fmtPct, fmtPerKg, fmtRub } from "@/lib/format";

describe("unified number formatting", () => {
  it("uses spaces for thousands and exactly two decimals", () => {
    expect(fmtRub(1234567.8)).toBe("1 234 567,80");
    expect(fmtKg(3530)).toBe("3 530,00");
    expect(fmtPerKg(36.802865642)).toBe("36,80");
    expect(fmtMln(1_016_798_942.1)).toBe("1 016,80 млн");
    expect(fmtPct(-3.5)).toBe("−3,50%");
  });
});
