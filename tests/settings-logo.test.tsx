import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import toast from "react-hot-toast";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Settings from "@/src/pages/settings/Settings";
import { apiCalls, mockRoutes } from "./helpers/api-mock";
import { renderWithClient } from "./helpers/render";

vi.mock("@/src/api/index", async () => (await import("./helpers/api-mock")).apiModuleMock);

const LOGO_URL = "https://storage.test/product-image/uploads/logo.png";

const png = () => new File(["x"], "logo.png", { type: "image/png" });

const pickFile = async (file: File) => {
  const user = userEvent.setup({ applyAccept: false });
  await screen.findByRole("button", { name: /Загрузить логотип/ });
  const input = document.querySelector<HTMLInputElement>('input[type="file"]')!;
  await user.upload(input, file);
};

beforeEach(() => {
  vi.restoreAllMocks();
  mockRoutes({
    "GET /user/profile": () => ({ user: { id: 1, name: "Продавец", role: "OWNER" } }),
    "GET /shops/my": () => ({ shop: { id: 1, name: "Магазин", isActive: true } }),
    "POST /upload/file": () => ({ name: "logo.png", url: LOGO_URL }),
    "PATCH /shops/update": () => ({ shop: { id: 1, logo: LOGO_URL } }),
  });
});

describe("store logo upload", () => {
  it("uploads the chosen file and saves its URL as the store logo", async () => {
    renderWithClient(<Settings />);

    await pickFile(png());

    await waitFor(() => expect(apiCalls("PATCH /shops/update")).toHaveLength(1));
    expect(apiCalls("POST /upload/file")).toHaveLength(1);
    expect(apiCalls("PATCH /shops/update")[0].data).toEqual({ logo: LOGO_URL });
  });

  it("refuses a format the server would reject without calling it", async () => {
    const errorToast = vi.spyOn(toast, "error");
    renderWithClient(<Settings />);

    await pickFile(new File(["<svg/>"], "logo.svg", { type: "image/svg+xml" }));

    await waitFor(() => expect(errorToast).toHaveBeenCalled());
    expect(apiCalls("POST /upload/file")).toHaveLength(0);
  });
});
