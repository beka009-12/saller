import { describe, expect, it } from "vitest";
import {
  bannerFormError,
  buildBannerPayload,
  promotionLabel,
  type BannerFormState,
} from "@/src/lib/banner-form";

const form = (overrides: Partial<BannerFormState> = {}): BannerFormState => ({
  title: "  Распродажа ",
  subtitle: " Только неделю ",
  imageUrl: "",
  theme: "DARK",
  promotionType: "PERCENT",
  value: "30",
  endAt: "2030-01-01T10:00",
  productIds: [1, 2],
  promoCode: "",
  ...overrides,
});

describe("buildBannerPayload", () => {
  it("sends the promotion with its products", () => {
    expect(buildBannerPayload(form())).toEqual({
      title: "Распродажа",
      subtitle: "Только неделю",
      theme: "DARK",
      endAt: "2030-01-01T10:00",
      promotion: { type: "PERCENT", value: 30, productIds: [1, 2] },
    });
  });

  it("sends no promotion for a plain ad", () => {
    const payload = buildBannerPayload(form({ promotionType: "NONE" }));

    expect(payload).not.toHaveProperty("promotion");
  });

  it("adds the image and promo code only when filled in", () => {
    const payload = buildBannerPayload(form({ imageUrl: "https://cdn/a.png", promoCode: "SUMMER" }));

    expect(payload.imageUrl).toBe("https://cdn/a.png");
    expect(payload.promoCode).toBe("SUMMER");
    expect(buildBannerPayload(form())).not.toHaveProperty("imageUrl");
    expect(buildBannerPayload(form())).not.toHaveProperty("promoCode");
  });
});

describe("bannerFormError", () => {
  it.each([
    ["a missing title", { title: "  " }],
    ["a missing end date", { endAt: "" }],
    ["a promotion without products", { productIds: [] }],
    ["a missing value", { value: "" }],
    ["a percent over 90", { value: "91" }],
    ["a percent under 1", { value: "0" }],
    ["a fixed price of zero", { promotionType: "FIXED_PRICE" as const, value: "0" }],
  ])("reports %s", (_label, overrides) => {
    expect(bannerFormError(form(overrides))).not.toBeNull();
  });

  it("accepts a plain ad without products or a value", () => {
    expect(bannerFormError(form({ promotionType: "NONE", value: "", productIds: [] }))).toBeNull();
  });

  it("accepts a valid promotion", () => {
    expect(bannerFormError(form())).toBeNull();
  });
});

describe("promotionLabel", () => {
  it("builds the text from the promotion, so it cannot disagree with the discount", () => {
    expect(promotionLabel({ type: "PERCENT", value: "30.00" })).toBe("−30%");
    expect(promotionLabel({ type: "FIXED_PRICE", value: "4990.00" })).toMatch(/^4\s990 сом$/);
    expect(promotionLabel(null)).toBe("Без скидки");
  });
});
