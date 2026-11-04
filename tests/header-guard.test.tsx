import { waitFor } from "@testing-library/react";
import toast from "react-hot-toast";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Header from "@/src/layout/header/Header";
import { httpFailure, mockRoutes } from "./helpers/api-mock";
import { routerMock } from "./helpers/navigation";
import { renderWithClient } from "./helpers/render";

vi.mock("next/navigation", async () => (await import("./helpers/navigation")).navigationModuleMock);
vi.mock("@/src/api/index", async () => (await import("./helpers/api-mock")).apiModuleMock);

const owner = { user: { id: 1, name: "Продавец", email: "s@test.kg", role: "OWNER" } };
const shop = { shop: { id: 1, name: "Магазин", isActive: true } };

beforeEach(() => {
  routerMock.replace.mockClear();
  localStorage.setItem("token", "secret");
});

describe("Header access guard", () => {
  it("leaves a seller with a store on the page", async () => {
    let shopLoaded = false;
    mockRoutes({
      "GET /user/profile": () => owner,
      "GET /shops/my": () => {
        shopLoaded = true;
        return shop;
      },
    });

    renderWithClient(<Header />);
    await waitFor(() => expect(shopLoaded).toBe(true));
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(routerMock.replace).not.toHaveBeenCalled();
    expect(localStorage.getItem("token")).toBe("secret");
  });

  it("sends a seller without a store to store creation", async () => {
    mockRoutes({
      "GET /user/profile": () => owner,
      "GET /shops/my": () => {
        throw httpFailure(404, "Магазин не найден");
      },
    });

    renderWithClient(<Header />);

    await waitFor(() => expect(routerMock.replace).toHaveBeenCalledWith("/store"));
    expect(localStorage.getItem("token")).toBe("secret");
  });

  it("does not treat a server failure as a missing store", async () => {
    let shopCalled = false;
    mockRoutes({
      "GET /user/profile": () => owner,
      "GET /shops/my": () => {
        shopCalled = true;
        throw httpFailure(500);
      },
    });

    renderWithClient(<Header />);
    await waitFor(() => expect(shopCalled).toBe(true));
    await new Promise((resolve) => setTimeout(resolve, 20));

    expect(routerMock.replace).not.toHaveBeenCalledWith("/store");
  });

  it("signs a buyer account out with an explanation", async () => {
    const errorToast = vi.spyOn(toast, "error");
    mockRoutes({
      "GET /user/profile": () => ({ user: { ...owner.user, role: "USER" } }),
      "GET /shops/my": () => {
        throw httpFailure(403);
      },
    });

    renderWithClient(<Header />);

    await waitFor(() => expect(routerMock.replace).toHaveBeenCalledWith("/register"));
    expect(localStorage.getItem("token")).toBeNull();
    expect(errorToast).toHaveBeenCalledWith(expect.stringContaining("покупател"));
  });

  it("drops an expired token and goes to sign-in", async () => {
    mockRoutes({
      "GET /user/profile": () => {
        throw httpFailure(401);
      },
      "GET /shops/my": () => {
        throw httpFailure(401);
      },
    });

    renderWithClient(<Header />);

    await waitFor(() => expect(routerMock.replace).toHaveBeenCalledWith("/register"));
    expect(localStorage.getItem("token")).toBeNull();
  });
});
