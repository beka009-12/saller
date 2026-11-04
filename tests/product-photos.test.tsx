import { fireEvent, screen, waitFor } from "@testing-library/react";
import toast from "react-hot-toast";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import ProductCard from "@/src/components/product/ProductCard";
import CreateProduct from "@/src/pages/product/CreateProduct";
import ProductDetail from "@/src/ui/product-detail/ProductDetail";
import { mockRoutes } from "./helpers/api-mock";
import { renderWithClient } from "./helpers/render";

vi.mock("next/navigation", async () => (await import("./helpers/navigation")).navigationModuleMock);
vi.mock("@/src/api/index", async () => (await import("./helpers/api-mock")).apiModuleMock);

const product = {
  id: 5,
  title: "Футболка",
  description: "Описание",
  price: "1000.00",
  newPrice: null,
  stockCount: 4,
  soldCount: 0,
  sizes: ["M"],
  colors: ["black"],
  images: [],
  category: { id: 1, name: "Одежда" },
  productImages: [{ id: 11, url: "https://storage.test/uploads/1.png", isMain: true }],
};

let previewCounter = 0;

beforeAll(() => {
  URL.createObjectURL = () => `blob:preview-${++previewCounter}`;
  URL.revokeObjectURL = () => undefined;
});

beforeEach(() => {
  vi.restoreAllMocks();
  mockRoutes({
    "GET /commodity/product/owner/5": () => ({ product }),
    "GET /category/categories/tree": () => [],
  });
});

describe("product photos in the dashboard", () => {
  it("shows a new product's photo on its card", () => {
    renderWithClient(<ProductCard product={product} onEdit={() => undefined} reduce />);

    const sources = Array.from(document.querySelectorAll("img")).map((img) => img.getAttribute("src"));
    expect(sources).toContain("https://storage.test/uploads/1.png");
  });

  it("shows a new product's photo on its page", async () => {
    renderWithClient(<ProductDetail id={5} />);

    await screen.findByText("Футболка");
    await waitFor(() => {
      const sources = Array.from(document.querySelectorAll("img")).map((img) => img.getAttribute("src"));
      expect(sources).toContain("https://storage.test/uploads/1.png");
    });
  });
});

describe("photos step of the create product form", () => {
  const pick = (files: File[]) =>
    fireEvent.change(document.querySelector<HTMLInputElement>('input[type="file"]')!, {
      target: { files },
    });

  it("keeps at most the 8 photos the server accepts", async () => {
    renderWithClient(<CreateProduct />);

    pick(Array.from({ length: 10 }, (_, i) => new File(["x"], `${i}.png`, { type: "image/png" })));

    await waitFor(() => expect(document.querySelectorAll('img[src^="blob:"]')).toHaveLength(8));
  });

  it("tells the seller when a file is refused", async () => {
    const errorToast = vi.spyOn(toast, "error");
    renderWithClient(<CreateProduct />);

    pick([new File(["x"], "a.gif", { type: "image/gif" })]);

    await waitFor(() => expect(errorToast).toHaveBeenCalled());
    expect(document.querySelectorAll('img[src^="blob:"]')).toHaveLength(0);
  });
});
