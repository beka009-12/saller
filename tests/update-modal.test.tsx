import { fireEvent, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import UpdateModal from "@/src/ui/card-buttons/updateModal/UpdateModal";
import { apiCalls, mockRoutes } from "./helpers/api-mock";
import { renderWithClient } from "./helpers/render";

vi.mock("@/src/api/index", async () => (await import("./helpers/api-mock")).apiModuleMock);

const product: Record<string, unknown> = {
  id: 5,
  categoryId: 3,
  title: "Футболка",
  description: "Описание футболки",
  price: "1000.00",
  newPrice: "800.00",
  manualPrice: "800.00",
  stockCount: 4,
  brandName: "Nike",
  material: null,
  gender: "UNISEX",
  season: "ALL_SEASON",
  sizes: ["M"],
  colors: ["black"],
  images: [],
  productImages: [
    { id: 11, url: "https://storage.test/uploads/1.png", isMain: true },
    { id: 12, url: "https://storage.test/uploads/2.png", isMain: false },
  ],
};

const png = () => new File(["x"], "new.png", { type: "image/png" });

const fileInput = () => document.querySelector<HTMLInputElement>('input[type="file"]')!;

beforeAll(() => {
  URL.createObjectURL = () => "blob:preview";
  URL.revokeObjectURL = () => undefined;
});

beforeEach(() => {
  mockRoutes({
    "GET /commodity/product/owner/5": () => ({ product }),
    "PATCH /commodity/product-update/5": () => ({ product }),
    "POST /commodity/product/5/images": () => ({ product }),
    "DELETE /commodity/product/5/images/12": () => ({ product }),
  });
});

const openForm = async (onClose = vi.fn()) => {
  const rendered = renderWithClient(<UpdateModal productId={5} onClose={onClose} />);
  await waitFor(() => expect(screen.getByPlaceholderText("Название товара")).toHaveValue("Футболка"));
  return { ...rendered, onClose };
};

describe("UpdateModal", () => {
  it("shows the product's current photos", async () => {
    await openForm();

    const sources = screen.getAllByRole("presentation").map((img) => img.getAttribute("src"));
    expect(sources).toEqual(["https://storage.test/uploads/1.png", "https://storage.test/uploads/2.png"]);
  });

  it("does not offer a banner's discount as the seller's own price", async () => {
    product.newPrice = "500.00";
    product.manualPrice = null;
    await openForm();

    expect(screen.queryByDisplayValue("500.00")).not.toBeInTheDocument();
    product.newPrice = "800.00";
    product.manualPrice = "800.00";
  });

  it("removes the discount when the field is emptied", async () => {
    const user = userEvent.setup();
    await openForm();

    await user.clear(screen.getByDisplayValue("800.00"));
    await user.click(screen.getByRole("button", { name: "Сохранить" }));

    await waitFor(() => expect(apiCalls("PATCH /commodity/product-update/5")).toHaveLength(1));
    expect(apiCalls("PATCH /commodity/product-update/5")[0].data).toMatchObject({ newPrice: null });
  });

  it("uploads newly chosen photos on save", async () => {
    const user = userEvent.setup();
    const { onClose } = await openForm();

    await user.upload(fileInput(), png());
    await user.click(screen.getByRole("button", { name: "Сохранить" }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(apiCalls("POST /commodity/product/5/images")).toHaveLength(1);
  });

  it("does not call the photo endpoint when no photo was chosen", async () => {
    const user = userEvent.setup();
    const { onClose } = await openForm();

    await user.click(screen.getByRole("button", { name: "Сохранить" }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(apiCalls("POST /commodity/product/5/images")).toHaveLength(0);
  });

  it("does not offer more photos than the product can hold", async () => {
    const user = userEvent.setup({ applyAccept: false });
    await openForm();
    const files = Array.from({ length: 7 }, png);

    fireEvent.change(fileInput(), { target: { files } });
    await user.click(screen.getByRole("button", { name: "Сохранить" }));

    await waitFor(() => expect(apiCalls("POST /commodity/product/5/images")).toHaveLength(1));
    const body = apiCalls("POST /commodity/product/5/images")[0].data as FormData;
    expect(body.getAll("images")).toHaveLength(6);
  });

  it("deletes an existing photo only after confirmation", async () => {
    const user = userEvent.setup();
    await openForm();

    await user.click(screen.getByRole("button", { name: "Удалить фото 2" }));
    expect(apiCalls("DELETE /commodity/product/5/images/12")).toHaveLength(0);

    await user.click(screen.getByRole("button", { name: "Удалить" }));

    await waitFor(() => expect(apiCalls("DELETE /commodity/product/5/images/12")).toHaveLength(1));
  });

  it("refreshes the product list and page after saving", async () => {
    const user = userEvent.setup();
    const { client, onClose } = await openForm();
    const invalidate = vi.spyOn(client, "invalidateQueries");

    await user.click(screen.getByRole("button", { name: "Сохранить" }));

    await waitFor(() => expect(onClose).toHaveBeenCalled());
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["/commodity/my-products"] });
    expect(invalidate).toHaveBeenCalledWith({ queryKey: ["/commodity/product/owner/5"] });
  });
});
