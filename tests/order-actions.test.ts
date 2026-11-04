import { describe, expect, it } from "vitest";
import { getOrderActions } from "@/src/lib/order-actions";

describe("getOrderActions", () => {
  it.each([
    ["PENDING", "Подтвердить заказ", true, false],
    ["PAID", "Взять в работу", true, false],
    ["PROCESSING", "Отметить отправленным", true, true],
    ["SHIPPED", "Отметить завершённым", false, true],
    ["COMPLETED", undefined, false, false],
    ["CANCELED", undefined, false, false],
  ] as const)("%s", (status, nextLabel, canCancel, canTrack) => {
    expect(getOrderActions(status)).toEqual({ nextLabel, canCancel, canTrack });
  });
});
