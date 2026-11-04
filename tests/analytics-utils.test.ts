import { describe, expect, it } from "vitest";
import { buildChartData, calcStats } from "@/src/lib/analytics-utils";

describe("seller revenue", () => {
  const order = { id: 1, status: "COMPLETED", totalAmount: 1000, finalAmount: 1330, createdAt: new Date().toISOString() };

  it("counts the goods total, without the platform fee and delivery the buyer pays on top", () => {
    expect(calcStats([order])).toEqual({ revenue: 1000, avgCheck: 1000, count: 1 });
  });

  it("charts the same figure", () => {
    const points = buildChartData([order], "today");

    expect(points[0].revenue).toBe(1000);
  });

  it("parses the decimal strings the API returns", () => {
    expect(calcStats([{ ...order, totalAmount: "1500.50" as unknown as number }]).revenue).toBe(1500.5);
  });
});
