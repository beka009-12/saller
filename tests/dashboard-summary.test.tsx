import { screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Analytics from "@/src/pages/analytics/Analytics";
import Home from "@/src/pages/home/Home";
import { apiCalls, mockRoutes } from "./helpers/api-mock";
import { renderWithClient } from "./helpers/render";

vi.mock("motion/react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("motion/react")>()),
  useReducedMotion: () => true,
}));
vi.mock("next/navigation", async () => (await import("./helpers/navigation")).navigationModuleMock);
vi.mock("@/src/api/index", async () => (await import("./helpers/api-mock")).apiModuleMock);

const emptyCounts = { PENDING: 0, PAID: 0, PROCESSING: 0, SHIPPED: 0, COMPLETED: 0, CANCELED: 0, RETURNED: 0, REFUNDED: 0 };

const summaryOrder = (id: number) => ({
  id,
  status: "COMPLETED",
  totalAmount: "1000.00",
  createdAt: new Date().toISOString(),
  items: [{ productId: 1, quantity: 1, finalPriceAtBuy: "1000.00", product: { title: "Футболка" } }],
});

beforeEach(() => {
  mockRoutes({
    "GET /user/profile": () => ({ user: { id: 1, name: "Продавец", role: "OWNER" } }),
    "GET /shops/my": () => ({ shop: { id: 1, name: "Магазин", isActive: true } }),
    "GET /commodity/my-products": () => ({ products: [] }),
    "GET /shops/orders": () => ({ orders: [], total: 0, page: 1, limit: 5 }),
    "GET /shops/orders/summary": () => ({
      counts: { ...emptyCounts, PENDING: 3, PAID: 1 },
      orders: Array.from({ length: 30 }, (_, i) => summaryOrder(i + 1)),
    }),
  });
});

describe("Analytics page", () => {
  it("is built from every order in the period, not the first 20", async () => {
    renderWithClient(<Analytics />);

    await waitFor(() => expect(apiCalls("GET /shops/orders/summary")).toHaveLength(1));
    expect(apiCalls("GET /shops/orders")).toHaveLength(0);
    expect((await screen.findAllByText("30")).length).toBeGreaterThan(0);
  });

  it("asks for a stable, bounded period", async () => {
    renderWithClient(<Analytics />);

    await waitFor(() => expect(apiCalls("GET /shops/orders/summary")).toHaveLength(1));
    const { from } = apiCalls("GET /shops/orders/summary")[0].params as { from: string };
    const days = (Date.now() - new Date(from).getTime()) / (24 * 3600 * 1000);
    expect(days).toBeGreaterThan(29);
    expect(days).toBeLessThan(31);
  });
});

describe("Dashboard", () => {
  it("counts orders waiting for the seller from the summary", async () => {
    renderWithClient(<Home />);

    expect(await screen.findByText("Новые заказы")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText("4")).toBeInTheDocument());
  });

  it("asks only for the five recent orders it lists", async () => {
    renderWithClient(<Home />);

    await waitFor(() => expect(apiCalls("GET /shops/orders")).toHaveLength(1));
    expect(apiCalls("GET /shops/orders")[0].params).toMatchObject({ limit: 5 });
  });
});
