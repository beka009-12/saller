import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import toast from "react-hot-toast";
import { beforeEach, describe, expect, it, vi } from "vitest";
import OrderPanel from "@/src/components/order/OrderPanel";
import type { ShopOrder } from "@/src/components/order/OrderListItem";
import { apiCalls, httpFailure, mockRoutes } from "./helpers/api-mock";
import { renderWithClient } from "./helpers/render";

vi.mock("@/src/api/index", async () => (await import("./helpers/api-mock")).apiModuleMock);

const order = (overrides: Partial<ShopOrder> = {}): ShopOrder => ({
  id: 7,
  status: "PENDING",
  createdAt: new Date().toISOString(),
  finalAmount: 1080,
  deliveryName: "Покупатель",
  deliveryPhone: "+996700111222",
  deliveryAddress: "ул. Тестовая, 1",
  items: [{ id: 1, finalPriceAtBuy: 500, quantity: 2, product: { id: 1, title: "Футболка", price: 500 } }],
  ...overrides,
});

beforeEach(() => {
  vi.restoreAllMocks();
  mockRoutes({
    "PATCH /shops/orders/7/advance": () => ({ order: {} }),
    "PATCH /shops/orders/7/cancel": () => ({ order: {} }),
    "PATCH /shops/orders/7/tracking": () => ({ order: {} }),
  });
});

describe("OrderPanel", () => {
  it("lets the seller confirm a new order", async () => {
    const user = userEvent.setup();
    renderWithClient(<OrderPanel order={order()} reduce />);

    await user.click(screen.getByRole("button", { name: "Подтвердить заказ" }));

    await waitFor(() => expect(apiCalls("PATCH /shops/orders/7/advance")).toHaveLength(1));
  });

  it("refreshes the order list and summary after a change", async () => {
    const user = userEvent.setup();
    const { client } = renderWithClient(<OrderPanel order={order()} reduce />);
    const invalidate = vi.spyOn(client, "invalidateQueries");

    await user.click(screen.getByRole("button", { name: "Подтвердить заказ" }));

    await waitFor(() => expect(invalidate).toHaveBeenCalledWith({ queryKey: ["/shops/orders"] }));
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["/shops/orders/summary"] });
  });

  it("cancels only after confirmation", async () => {
    const user = userEvent.setup();
    renderWithClient(<OrderPanel order={order()} reduce />);

    await user.click(screen.getByRole("button", { name: "Отменить заказ" }));
    expect(apiCalls("PATCH /shops/orders/7/cancel")).toHaveLength(0);

    await user.click(screen.getByRole("button", { name: "Да, отменить" }));

    await waitFor(() => expect(apiCalls("PATCH /shops/orders/7/cancel")).toHaveLength(1));
  });

  it.each(["SHIPPED", "COMPLETED", "CANCELED", "RETURNED", "REFUNDED"] as const)("offers no cancellation for a %s order", (status) => {
    renderWithClient(<OrderPanel order={order({ status })} reduce />);

    expect(screen.queryByRole("button", { name: "Отменить заказ" })).not.toBeInTheDocument();
  });

  it("offers no actions on a completed order", () => {
    renderWithClient(<OrderPanel order={order({ status: "COMPLETED" })} reduce />);

    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("saves a tracking number on an order in work", async () => {
    const user = userEvent.setup();
    renderWithClient(<OrderPanel order={order({ status: "PROCESSING" })} reduce />);

    await user.type(screen.getByPlaceholderText("Трек-номер"), "KG123456");
    await user.click(screen.getByRole("button", { name: "Сохранить" }));

    await waitFor(() => expect(apiCalls("PATCH /shops/orders/7/tracking")).toHaveLength(1));
    expect(apiCalls("PATCH /shops/orders/7/tracking")[0].data).toEqual({ trackingNumber: "KG123456" });
  });

  it("shows the saved tracking number", () => {
    renderWithClient(<OrderPanel order={order({ status: "SHIPPED", trackingNumber: "KG999" })} reduce />);

    expect(screen.getByPlaceholderText("Трек-номер")).toHaveValue("KG999");
  });

  it("asks for no tracking number on a new order", () => {
    renderWithClient(<OrderPanel order={order()} reduce />);

    expect(screen.queryByPlaceholderText("Трек-номер")).not.toBeInTheDocument();
  });

  it("shows the server's reason when the status cannot change", async () => {
    const errorToast = vi.spyOn(toast, "error");
    mockRoutes({
      "PATCH /shops/orders/7/advance": () => {
        throw httpFailure(400, "Нельзя изменить статус заказа");
      },
    });
    const user = userEvent.setup();
    renderWithClient(<OrderPanel order={order()} reduce />);

    await user.click(screen.getByRole("button", { name: "Подтвердить заказ" }));

    await waitFor(() => expect(errorToast).toHaveBeenCalledWith("Нельзя изменить статус заказа"));
  });
});
