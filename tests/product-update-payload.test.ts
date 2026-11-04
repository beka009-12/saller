import { describe, expect, it } from "vitest";
import { buildProductUpdatePayload, type ProductEditForm } from "@/src/lib/product-update-payload";

const form: ProductEditForm = {
  title: "  Футболка  ",
  description: " Описание ",
  price: "1000",
  newPrice: "800",
  brandName: " Nike ",
  material: " Хлопок ",
  gender: "MALE",
  season: "ALL_SEASON",
  variants: [{ size: "M", color: "black", stockCount: 5 }],
};

describe("buildProductUpdatePayload", () => {
  it("converts form strings into the API payload", () => {
    expect(buildProductUpdatePayload(form, 7)).toEqual({
      categoryId: 7,
      title: "Футболка",
      description: "Описание",
      price: 1000,
      newPrice: 800,
      brandName: "Nike",
      material: "Хлопок",
      gender: "MALE",
      season: "ALL_SEASON",
      variants: [{ size: "M", color: "black", stockCount: 5 }],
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

  it("falls back to UNISEX and ALL_SEASON when not chosen", () => {
    const payload = buildProductUpdatePayload({ ...form, gender: "", season: "" }, 7);

    expect(payload.gender).toBe("UNISEX");
    expect(payload.season).toBe("ALL_SEASON");
  });
});
