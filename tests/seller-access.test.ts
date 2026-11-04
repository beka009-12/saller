import { describe, expect, it } from "vitest";
import { resolveSellerAccess } from "@/src/lib/seller-access";

describe("resolveSellerAccess", () => {
  const seller = { isLoading: false, isProfileError: false, role: "OWNER", shopMissing: false };

  it.each([
    ["waits while loading", { isLoading: true, role: undefined }, "loading"],
    ["sends a failed profile to sign-in", { isProfileError: true, role: undefined }, "signed-out"],
    ["sends a missing profile to sign-in", { role: undefined }, "signed-out"],
    ["turns away a buyer account", { role: "USER" }, "not-seller"],
    ["turns away an admin account", { role: "ADMIN" }, "not-seller"],
    ["sends a seller without a store to store creation", { shopMissing: true }, "no-store"],
    ["lets a seller with a store in", {}, "ok"],
  ] as const)("%s", (_label, overrides, expected) => {
    expect(resolveSellerAccess({ ...seller, ...overrides })).toBe(expected);
  });

  it("does not ask a buyer to create a store", () => {
    expect(resolveSellerAccess({ ...seller, role: "USER", shopMissing: true })).toBe("not-seller");
  });
});
