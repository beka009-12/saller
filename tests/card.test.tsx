import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import Card from "@/src/ui/card/Card";
import type { Product } from "@/src/api/generated/models/product";
import { renderWithClient } from "./helpers/render";

vi.mock("@/src/api/index", async () => (await import("./helpers/api-mock")).apiModuleMock);

describe("Card", () => {
  it("shows the photos from productImages", () => {
    const product = {
      id: 1,
      title: "Куртка",
      price: 1000,
      productImages: [{ url: "https://a/1.png" }, { url: "https://a/2.png" }],
    } as Product;

    const { container } = renderWithClient(<Card product={product} onEdit={() => {}} />);

    const sources = Array.from(container.querySelectorAll("img")).map((img) => img.getAttribute("src"));
    expect(sources).toEqual(["https://a/1.png", "https://a/2.png"]);
    expect(screen.getByText("1 / 2")).toBeInTheDocument();
  });
});
