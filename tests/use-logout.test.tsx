import { QueryClientProvider } from "@tanstack/react-query";
import { renderHook } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useLogout } from "@/src/hooks/use-logout";
import { createTestClient } from "./helpers/render";
import { routerMock } from "./helpers/navigation";

vi.mock("next/navigation", async () => (await import("./helpers/navigation")).navigationModuleMock);

beforeEach(() => {
  routerMock.replace.mockClear();
});

describe("useLogout", () => {
  it("removes the token, forgets the previous seller's data and goes to sign-in", () => {
    localStorage.setItem("token", "secret");
    const client = createTestClient();
    client.setQueryData(["/shops/orders"], { orders: [{ deliveryPhone: "+996700111222" }] });
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={client}>{children}</QueryClientProvider>
    );

    const { result } = renderHook(() => useLogout(), { wrapper });
    result.current();

    expect(localStorage.getItem("token")).toBeNull();
    expect(client.getQueryCache().getAll()).toHaveLength(0);
    expect(routerMock.replace).toHaveBeenCalledWith("/register");
  });
});
