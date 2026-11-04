import type { OrderStatus } from "@/src/api/generated/models";

export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  PENDING: "Новый",
  PAID: "Оплачен",
  PROCESSING: "В работе",
  SHIPPED: "В пути",
  COMPLETED: "Завершён",
  CANCELED: "Отменён",
  RETURNED: "Возвращён",
  REFUNDED: "Деньги возвращены",
};

const NEXT_ACTION_LABEL: Partial<Record<OrderStatus, string>> = {
  PENDING: "Подтвердить заказ",
  PAID: "Взять в работу",
  PROCESSING: "Отметить отправленным",
  SHIPPED: "Отметить завершённым",
};

const CANCELABLE: OrderStatus[] = ["PENDING", "PAID", "PROCESSING"];
const TRACKABLE: OrderStatus[] = ["PROCESSING", "SHIPPED"];

export interface OrderActions {
  nextLabel: string | undefined;
  canCancel: boolean;
  canTrack: boolean;
}

export function getOrderActions(status: OrderStatus): OrderActions {
  return {
    nextLabel: NEXT_ACTION_LABEL[status],
    canCancel: CANCELABLE.includes(status),
    canTrack: TRACKABLE.includes(status),
  };
}
