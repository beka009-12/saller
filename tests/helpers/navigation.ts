import { vi } from "vitest";

export const routerMock = {
  push: vi.fn(),
  replace: vi.fn(),
  back: vi.fn(),
  refresh: vi.fn(),
  forward: vi.fn(),
  prefetch: vi.fn(),
};

export const searchParamsMock = { current: new URLSearchParams() };

export const navigationModuleMock = {
  useRouter: () => routerMock,
  usePathname: () => "/",
  useSearchParams: () => searchParamsMock.current,
};
