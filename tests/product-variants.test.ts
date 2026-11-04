import { describe, expect, it } from "vitest";
import { buildVariantInputs, draftsFromVariants, variantKey } from "@/src/lib/product-variants";

describe("buildVariantInputs", () => {
  it("makes one variant per size and color", () => {
    const drafts = { [variantKey("M", "black")]: { stockCount: "3" } };

    expect(buildVariantInputs(["M", "L"], ["black"], drafts)).toEqual([
      { size: "M", color: "black", stockCount: 3 },
      { size: "L", color: "black", stockCount: 0 },
    ]);
  });

  it("treats an empty stock field as zero", () => {
    const drafts = { [variantKey("M", "black")]: { stockCount: "" } };

    expect(buildVariantInputs(["M"], ["black"], drafts)[0].stockCount).toBe(0);
  });

  it("keeps the price and SKU the form does not edit", () => {
    const drafts = draftsFromVariants([
      { size: "M", color: "black", stockCount: 2, price: 1700, sku: "TS-M" },
    ]);

    expect(buildVariantInputs(["M"], ["black"], drafts)).toEqual([
      { size: "M", color: "black", stockCount: 2, price: 1700, sku: "TS-M" },
    ]);
  });

  it("drops combinations no longer selected", () => {
    const drafts = draftsFromVariants([
      { size: "M", color: "black", stockCount: 2 },
      { size: "L", color: "black", stockCount: 4 },
    ]);

    expect(buildVariantInputs(["L"], ["black"], drafts)).toEqual([
      { size: "L", color: "black", stockCount: 4 },
    ]);
  });
});

describe("draftsFromVariants", () => {
  it("skips missing fields from the API", () => {
    expect(draftsFromVariants(undefined)).toEqual({});
    expect(draftsFromVariants([{ size: "M" }])).toEqual({});
  });
});
