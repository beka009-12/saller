import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import BannerPage from "@/src/pages/banner/Banner";
import { apiCalls, mockRoutes } from "./helpers/api-mock";
import { renderWithClient } from "./helpers/render";

vi.mock("@/src/api/index", async () => (await import("./helpers/api-mock")).apiModuleMock);

const inTenDays = () => new Date(Date.now() + 10 * 24 * 3600 * 1000).toISOString();

const banner = (overrides = {}) => ({
  id: 1,
  title: "Распродажа",
  accent: "−20%",
  promoType: "PERCENT",
  promoTag: "SALE",
  color: "#5533eb",
  status: "PENDING",
  rejectReason: null,
  deadline: inTenDays(),
  products: [],
  slot: { isPaid: false },
  ...overrides,
});

const routes = (banners: ReturnType<typeof banner>[]) => ({
  "GET /user/profile": () => ({ user: { id: 1, name: "Продавец", role: "OWNER" } }),
  "GET /shops/my": () => ({ shop: { id: 1, name: "Магазин", isActive: true } }),
  "GET /commodity/my-products": () => ({ products: [] }),
  "GET /banner/my": () => ({ banners }),
  "PATCH /banner/1/cancel": () => ({ banner: {} }),
});

describe("Banners page", () => {
  beforeEach(() => {
    mockRoutes(routes([banner()]));
  });

  it("lists the seller's own banners, not the public ones of other stores", async () => {
    renderWithClient(<BannerPage />);

    expect(await screen.findByText("Распродажа")).toBeInTheDocument();
    expect(apiCalls("GET /banner/active")).toHaveLength(0);
  });

  it("shows why a banner was rejected", async () => {
    mockRoutes(routes([banner({ status: "REJECTED", rejectReason: "Некорректное изображение" })]));

    renderWithClient(<BannerPage />);

    expect(await screen.findByText(/Некорректное изображение/)).toBeInTheDocument();
  });

  it("does not call an approved but unpaid banner active", async () => {
    mockRoutes(routes([banner({ status: "APPROVED" })]));

    renderWithClient(<BannerPage />);

    await screen.findByText("Распродажа");
    expect(screen.getByText("Ожидает оплаты")).toBeInTheDocument();
  });

  it("withdraws a banner only after confirmation", async () => {
    const user = userEvent.setup();
    renderWithClient(<BannerPage />);

    await user.click(await screen.findByRole("button", { name: "Отменить баннер" }));
    expect(apiCalls("PATCH /banner/1/cancel")).toHaveLength(0);

    await user.click(screen.getByRole("button", { name: "Да, отменить" }));

    await waitFor(() => expect(apiCalls("PATCH /banner/1/cancel")).toHaveLength(1));
  });

  it("offers no withdrawal for a rejected banner", async () => {
    mockRoutes(routes([banner({ status: "REJECTED" })]));

    renderWithClient(<BannerPage />);

    await screen.findByText("Распродажа");
    expect(screen.queryByRole("button", { name: "Отменить баннер" })).not.toBeInTheDocument();
  });
});
