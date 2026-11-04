import { describe, expect, it } from "vitest";
import { buildProductUpdatePayload, type ProductEditForm } from "@/src/lib/product-update-payload";

const form: ProductEditForm = {
  title: "  Футболка  ",
  description: " Описание ",
  price: "1000",
  newPrice: "800",
  stockCount: "5",
  brandName: " Nike ",
  material: " Хлопок ",
  gender: "MALE",
  season: "ALL_SEASON",
  sizes: ["M"],
  colors: ["black"],
};

describe("buildProductUpdatePayload", () => {
  it("converts form strings into the API payload", () => {
    expect(buildProductUpdatePayload(form, 7)).toEqual({
      categoryId: 7,
      title: "Футболка",
      description: "Описание",
      price: 1000,
      newPrice: 800,
      stockCount: 5,
      brandName: "Nike",
      material: "Хлопок",
      gender: "MALE",
      season: "ALL_SEASON",
      sizes: ["M"],
      colors: ["black"],
    });
  });

  it("removes the discount when the field is emptied", () => {
    expect(buildProductUpdatePayload({ ...form, newPrice: "" }, 7).newPrice).toBeNull();
  });

  it("clears the brand and material when they are emptied", () => {
    const payload = buildProductUpdatePayload({ ...form, brandName: "  ", material: "" }, 7);

    expect(payload.brandName).toBeNull();
    expect(payload.material).toBeNull();
  });

  it("keeps a stock of zero as zero", () => {
    expect(buildProductUpdatePayload({ ...form, stockCount: "0" }, 7).stockCount).toBe(0);
  });

  it("leaves the stock alone when the field is empty", () => {
    expect(buildProductUpdatePayload({ ...form, stockCount: "" }, 7).stockCount).toBeUndefined();
  });

  it("falls back to UNISEX and ALL_SEASON when not chosen", () => {
    const payload = buildProductUpdatePayload({ ...form, gender: "", season: "" }, 7);

    expect(payload.gender).toBe("UNISEX");
    expect(payload.season).toBe("ALL_SEASON");
  });
});
