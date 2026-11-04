import { describe, expect, it } from "vitest";
import { periodStartIso } from "@/src/lib/date-range";

describe("periodStartIso", () => {
  it("is stable within a day, so it can be part of a query key", () => {
    const morning = new Date(2026, 5, 15, 8, 0, 0);
    const evening = new Date(2026, 5, 15, 21, 30, 15);

    expect(periodStartIso(7, morning)).toBe(periodStartIso(7, evening));
  });

  it("starts at local midnight, counting today as the first day", () => {
    const now = new Date(2026, 5, 15, 8, 0, 0);

    expect(periodStartIso(1, now)).toBe(new Date(2026, 5, 15).toISOString());
    expect(periodStartIso(7, now)).toBe(new Date(2026, 5, 9).toISOString());
  });
});
