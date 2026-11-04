import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { AxiosRequestConfig } from "axios";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Order from "@/src/pages/order/Order";
import { apiCalls, mockRoutes } from "./helpers/api-mock";
import { renderWithClient } from "./helpers/render";

vi.mock("@/src/api/index", async () => (await import("./helpers/api-mock")).apiModuleMock);

const emptyCounts = { PENDING: 0, PAID: 0, PROCESSING: 0, SHIPPED: 0, COMPLETED: 0, CANCELED: 0, RETURNED: 0, REFUNDED: 0 };

const shopOrder = (id: number, overrides = {}) => ({
  id,
  status: "PENDING",
  createdAt: new Date().toISOString(),
  finalAmount: 1000,
  deliveryName: `Покупатель ${id}`,
  deliveryPhone: "+996700111222",
  deliveryAddress: "ул. Тестовая, 1",
  items: [{ id, finalPriceAtBuy: 1000, quantity: 1, product: { id: 1, title: "Футболка", price: 1000 } }],
  ...overrides,
});

const paged = (config: AxiosRequestConfig, all: ReturnType<typeof shopOrder>[]) => {
  const { page = 1, limit = 20 } = config.params as { page?: number; limit?: number };
  return { orders: all.slice((page - 1) * limit, page * limit), total: all.length, page, limit };
};

beforeEach(() => {
  mockRoutes({
    "GET /shops/orders/summary": () => ({ counts: emptyCounts, orders: [] }),
    "GET /shops/orders": () => ({ orders: [], total: 0, page: 1, limit: 20 }),
  });
});

describe("Orders page", () => {
  it("opens on new orders, so an unconfirmed order is the first thing the seller sees", async () => {
    mockRoutes({
      "GET /shops/orders/summary": () => ({ counts: { ...emptyCounts, PENDING: 1 }, orders: [] }),
      "GET /shops/orders": (config) => paged(config, [shopOrder(1)]),
    });

    renderWithClient(<Order />);

    expect((await screen.findAllByText("Покупатель 1")).length).toBeGreaterThan(0);
    expect(apiCalls("GET /shops/orders")[0].params).toMatchObject({ status: "PENDING" });
  });

  it("still shows a new order placed months ago by default", async () => {
    const old = new Date(Date.now() - 90 * 24 * 3600 * 1000).toISOString();
    mockRoutes({
      "GET /shops/orders/summary": () => ({ counts: { ...emptyCounts, PENDING: 1 }, orders: [] }),
      "GET /shops/orders": (config) => paged(config, [shopOrder(1, { createdAt: old })]),
    });

    renderWithClient(<Order />);

    expect((await screen.findAllByText("Покупатель 1")).length).toBeGreaterThan(0);
  });

  it("takes tab counts from the summary, not from the loaded page", async () => {
    mockRoutes({
      "GET /shops/orders/summary": () => ({
        counts: { ...emptyCounts, PENDING: 37, SHIPPED: 12 },
        orders: [],
      }),
      "GET /shops/orders": (config) => paged(config, []),
    });

    renderWithClient(<Order />);

    const newTab = await screen.findByRole("button", { name: /Новые/ });
    await waitFor(() => expect(within(newTab).getByText("37")).toBeInTheDocument());
    expect(within(screen.getByRole("button", { name: /В пути/ })).getByText("12")).toBeInTheDocument();
    expect(within(screen.getByRole("button", { name: /Все/ })).getByText("49")).toBeInTheDocument();
  });

  it("loads the next page on demand", async () => {
    const all = Array.from({ length: 25 }, (_, i) => shopOrder(i + 1));
    mockRoutes({
      "GET /shops/orders/summary": () => ({ counts: { ...emptyCounts, PENDING: 25 }, orders: [] }),
      "GET /shops/orders": (config) => paged(config, all),
    });
    const user = userEvent.setup();

    renderWithClient(<Order />);
    await screen.findByText("#20");
    expect(screen.queryByText("#21")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Показать ещё" }));

    expect(await screen.findByText("#25")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Показать ещё" })).not.toBeInTheDocument();
  });

  it("offers no extra page when everything is loaded", async () => {
    mockRoutes({
      "GET /shops/orders/summary": () => ({ counts: { ...emptyCounts, PENDING: 1 }, orders: [] }),
      "GET /shops/orders": (config) => paged(config, [shopOrder(1)]),
    });

    renderWithClient(<Order />);
    await screen.findByText("#1");

    expect(screen.queryByRole("button", { name: "Показать ещё" })).not.toBeInTheDocument();
  });
});
