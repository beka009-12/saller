import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import toast from "react-hot-toast";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Authentication from "@/src/pages/auth/Authentication";
import AuthStore from "@/src/pages/auth/AuthStote";
import { apiCalls, httpFailure, mockRoutes } from "./helpers/api-mock";
import { routerMock, searchParamsMock } from "./helpers/navigation";
import { renderWithClient } from "./helpers/render";

vi.mock("next/navigation", async () => (await import("./helpers/navigation")).navigationModuleMock);
vi.mock("@/src/api/index", async () => (await import("./helpers/api-mock")).apiModuleMock);
vi.mock("next/dynamic", () => ({ default: () => () => null }));

beforeEach(() => {
  routerMock.push.mockClear();
  searchParamsMock.current = new URLSearchParams();
  vi.restoreAllMocks();
});

describe("create store form", () => {
  beforeEach(() => {
    mockRoutes({ "POST /shops/create": () => ({ shop: { id: 1 } }) });
  });

  it("does not cut a typed address down to three words", async () => {
    const user = userEvent.setup();
    renderWithClient(<AuthStore />);
    const address = screen.getByPlaceholderText("Улица, дом...");

    await user.type(address, "ул. Манаса дом 45 кв 12");

    expect(address).toHaveValue("ул. Манаса дом 45 кв 12");
  });

  it("sends the whole address", async () => {
    const user = userEvent.setup();
    renderWithClient(<AuthStore />);

    await user.type(screen.getByPlaceholderText("Название магазина"), "Мой магазин");
    await user.type(screen.getByPlaceholderText("Улица, дом..."), "ул. Манаса дом 45 кв 12");
    await user.click(screen.getByRole("button", { name: "Создать магазин" }));

    await waitFor(() => expect(apiCalls("POST /shops/create")).toHaveLength(1));
    expect(apiCalls("POST /shops/create")[0].data).toMatchObject({
      name: "Мой магазин",
      address: "ул. Манаса дом 45 кв 12",
    });
  });

  it("shows the server's reason when creation fails", async () => {
    const errorToast = vi.spyOn(toast, "error");
    mockRoutes({
      "POST /shops/create": () => {
        throw httpFailure(409, "У вас уже есть магазин");
      },
    });
    const user = userEvent.setup();
    renderWithClient(<AuthStore />);

    await user.type(screen.getByPlaceholderText("Название магазина"), "Мой магазин");
    await user.click(screen.getByRole("button", { name: "Создать магазин" }));

    await waitFor(() => expect(errorToast).toHaveBeenCalledWith("У вас уже есть магазин"));
  });
});

describe("seller registration form", () => {
  const fill = async (user: ReturnType<typeof userEvent.setup>, overrides: { password?: string; phone?: string } = {}) => {
    await user.type(screen.getByPlaceholderText("Email"), "seller@test.kg");
    await user.type(screen.getByPlaceholderText("Пароль"), overrides.password ?? "Password123");
    await user.type(screen.getByPlaceholderText("Ваше имя"), "Продавец");
    if (overrides.phone !== "") {
      await user.type(screen.getByPlaceholderText("Телефон"), overrides.phone ?? "+996700000000");
    }
    await user.click(screen.getByRole("button", { name: "Зарегистрироваться" }));
  };

  beforeEach(() => {
    mockRoutes({ "POST /auth/sign-up-seller": () => ({ token: "t" }) });
  });

  it("registers with valid data and asks to create a store", async () => {
    const user = userEvent.setup();
    renderWithClient(<Authentication />);

    await fill(user);

    await waitFor(() => expect(routerMock.push).toHaveBeenCalledWith("/store"));
    expect(localStorage.getItem("token")).toBe("t");
  });

  it("does not submit without a phone, which the server requires", async () => {
    const user = userEvent.setup();
    renderWithClient(<Authentication />);

    await fill(user, { phone: "" });

    await waitFor(() => expect(screen.getByText(/телефон/i, { selector: "span" })).toBeInTheDocument());
    expect(apiCalls("POST /auth/sign-up-seller")).toHaveLength(0);
  });

  it("does not submit a password under 8 characters", async () => {
    const user = userEvent.setup();
    renderWithClient(<Authentication />);

    await fill(user, { password: "Short12" });

    await waitFor(() => expect(screen.getByText(/не короче 8/)).toBeInTheDocument());
    expect(apiCalls("POST /auth/sign-up-seller")).toHaveLength(0);
  });

  it("shows the server's reason when registration fails", async () => {
    const errorToast = vi.spyOn(toast, "error");
    mockRoutes({
      "POST /auth/sign-up-seller": () => {
        throw httpFailure(400, "Пользователь с таким email уже существует");
      },
    });
    const user = userEvent.setup();
    renderWithClient(<Authentication />);

    await fill(user);

    await waitFor(() =>
      expect(errorToast).toHaveBeenCalledWith("Пользователь с таким email уже существует"),
    );
  });
});

describe("seller sign-in form", () => {
  it("tells the seller to wait when attempts are rate limited", async () => {
    const errorToast = vi.spyOn(toast, "error");
    searchParamsMock.current = new URLSearchParams("mode=login");
    mockRoutes({
      "POST /auth/sign-in": () => {
        throw httpFailure(429, "Слишком много попыток. Повторите позже");
      },
    });
    const user = userEvent.setup();
    renderWithClient(<Authentication />);

    await user.type(screen.getByPlaceholderText("Email"), "seller@test.kg");
    await user.type(screen.getByPlaceholderText("Пароль"), "Password123");
    await user.click(screen.getByRole("button", { name: "Войти" }));

    await waitFor(() =>
      expect(errorToast).toHaveBeenCalledWith("Слишком много попыток. Повторите позже"),
    );
  });
});
