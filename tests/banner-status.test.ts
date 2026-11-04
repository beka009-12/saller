import { describe, expect, it } from "vitest";
import { bannerDisplayStatus, canCancelBanner } from "@/src/lib/banner-status";

const NOW = new Date("2026-06-15T12:00:00Z");
const future = "2026-07-01T00:00:00Z";
const past = "2026-06-01T00:00:00Z";

const banner = (overrides = {}) => ({
  status: "APPROVED" as const,
  slot: { paidAt: past, endAt: future },
  ...overrides,
});

describe("bannerDisplayStatus", () => {
  it.each([
    ["a paid approved banner is live", {}, "ACTIVE"],
    ["an approved banner without payment is not shown to buyers yet", { slot: { paidAt: null, endAt: future } }, "AWAITING_PAYMENT"],
    ["a pending banner is under review", { status: "PENDING" }, "PENDING"],
    ["a rejected banner stays rejected after its deadline", { status: "REJECTED", slot: { paidAt: past, endAt: past } }, "REJECTED"],
    ["an approved banner past its deadline has finished", { slot: { paidAt: past, endAt: past } }, "FINISHED"],
    ["a pending banner past its deadline has finished", { status: "PENDING", slot: { paidAt: past, endAt: past } }, "FINISHED"],
  ])("%s", (_label, overrides, expected) => {
    expect(bannerDisplayStatus(banner(overrides), NOW)).toBe(expected);
  });
});

describe("canCancelBanner", () => {
  it.each([
    ["ACTIVE", {}, true],
    ["AWAITING_PAYMENT", { slot: { paidAt: null, endAt: future } }, true],
    ["PENDING", { status: "PENDING" }, true],
    ["REJECTED", { status: "REJECTED" }, false],
    ["FINISHED", { slot: { paidAt: past, endAt: past } }, false],
  ])("%s", (_label, overrides, expected) => {
    expect(canCancelBanner(banner(overrides), NOW)).toBe(expected);
  });
});
