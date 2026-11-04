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
  subtitle: "Только неделю",
  theme: "RED",
  status: "PENDING",
  rejectReason: null,
  promotion: { type: "PERCENT", value: "20.00", products: [] },
  slot: { paidAt: null, endAt: inTenDays() },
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

  it("shows the discount from the promotion", async () => {
    renderWithClient(<BannerPage />);

    expect(await screen.findByText("−20%")).toBeInTheDocument();
  });

  it("creates a plain ad without products or a discount", async () => {
    const user = userEvent.setup();
    mockRoutes({
      ...routes([]),
      "POST /banner/1": () => ({ banner: { id: 2 } }),
    });
    renderWithClient(<BannerPage />);

    await user.click((await screen.findAllByRole("button", { name: "Создать баннер" }))[0]);
    await user.type(screen.getByLabelText("Заголовок *"), "Новая коллекция");
    await user.click(screen.getByRole("button", { name: "Без скидки" }));
    await user.type(screen.getByLabelText("Дата окончания *"), "2030-01-01T10:00");
    const submit = screen.getAllByRole("button", { name: "Создать баннер" }).at(-1)!;
    await user.click(submit);

    await waitFor(() => expect(apiCalls("POST /banner/1")).toHaveLength(1));
    expect(apiCalls("POST /banner/1")[0]).toMatchObject({
      data: { title: "Новая коллекция", endAt: "2030-01-01T10:00", theme: "RED" },
    });
  });

  it("does not ask for products until a discount is chosen", async () => {
    const user = userEvent.setup();
    renderWithClient(<BannerPage />);

    await user.click((await screen.findAllByRole("button", { name: "Создать баннер" }))[0]);
    expect(screen.getByText(/Товары \*/)).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Без скидки" }));

    expect(screen.queryByText(/Товары \*/)).not.toBeInTheDocument();
  });

  it("offers no withdrawal for a rejected banner", async () => {
    mockRoutes(routes([banner({ status: "REJECTED" })]));

    renderWithClient(<BannerPage />);

    await screen.findByText("Распродажа");
    expect(screen.queryByRole("button", { name: "Отменить баннер" })).not.toBeInTheDocument();
  });
});
