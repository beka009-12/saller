import { describe, expect, it } from "vitest";
import { productImageUrls, splitImageFiles } from "@/src/lib/product-images";

const file = (name: string, type: string, size = 10) => {
  const f = new File(["x"], name, { type });
  Object.defineProperty(f, "size", { value: size });
  return f;
};

describe("productImageUrls", () => {
  it("reads photos from productImages, where new products keep them", () => {
    expect(
      productImageUrls({ images: [], productImages: [{ url: "https://a/1.png" }, { url: "https://a/2.png" }] }),
    ).toEqual(["https://a/1.png", "https://a/2.png"]);
  });

  it("falls back to the legacy images field for old products", () => {
    expect(productImageUrls({ images: ["https://a/old.png"], productImages: [] })).toEqual(["https://a/old.png"]);
  });

  it("returns nothing for a product without photos", () => {
    expect(productImageUrls({})).toEqual([]);
  });
});

describe("splitImageFiles", () => {
  it("accepts the formats the server accepts", () => {
    const files = [file("a.jpg", "image/jpeg"), file("b.png", "image/png"), file("c.webp", "image/webp"), file("d.avif", "image/avif")];

    const { accepted, rejected } = splitImageFiles(files, 8);

    expect(accepted).toHaveLength(4);
    expect(rejected).toBe(0);
  });

  it("rejects formats the server would refuse", () => {
    const { accepted, rejected } = splitImageFiles([file("a.svg", "image/svg+xml"), file("b.gif", "image/gif")], 8);

    expect(accepted).toEqual([]);
    expect(rejected).toBe(2);
  });

  it("rejects a file over 5 MB and accepts one exactly at the limit", () => {
    const atLimit = file("ok.png", "image/png", 5 * 1024 * 1024);
    const over = file("big.png", "image/png", 5 * 1024 * 1024 + 1);

    const { accepted, rejected } = splitImageFiles([atLimit, over], 8);

    expect(accepted).toEqual([atLimit]);
    expect(rejected).toBe(1);
  });

  it("only takes as many files as there are free slots", () => {
    const files = [file("a.png", "image/png"), file("b.png", "image/png"), file("c.png", "image/png")];

    const { accepted, rejected } = splitImageFiles(files, 2);

    expect(accepted).toEqual([files[0], files[1]]);
    expect(rejected).toBe(1);
  });
});
