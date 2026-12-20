import type { OrderDetail } from "@/lib/api/order-actions";
import type { OrderStatus } from "@/lib/types";

export function toOrderStatus(status: OrderDetail["status"]): OrderStatus {
  const statuses: Record<OrderDetail["status"], OrderStatus> = {
    Pending: "pending",
    Confirmed: "confirmed",
    Shipping: "shipping",
    Delivered: "delivered",
    Cancelled: "cancelled",
  };
  return statuses[status];
}

export const paymentMethodLabel: Record<OrderDetail["paymentMethod"], string> = {
  CashOnDelivery: "Thanh toán khi nhận hàng (COD)",
  CreditCard: "Thanh toán online (thử nghiệm)",
};

export const paymentStatusLabel: Record<OrderDetail["paymentStatus"], string> = {
  Pending: "Chưa thanh toán",
  Paid: "Đã thanh toán",
  Failed: "Thanh toán thất bại",
  Refunded: "Đã hoàn tiền",
};

/** A card order can still be paid through the mock gateway. */
export function awaitsOnlinePayment(order: Pick<OrderDetail, "paymentMethod" | "paymentStatus" | "status">) {
  return order.paymentMethod === "CreditCard" && order.paymentStatus === "Pending" && order.status !== "Cancelled";
}

export const paymentMethodShortLabel: Record<OrderDetail["paymentMethod"], string> = {
  CashOnDelivery: "COD",
  CreditCard: "Online",
};

/** COD orders stay "Pending" until delivery, which reads better as "collected on delivery". */
export function paymentStatusText(order: Pick<OrderDetail, "paymentMethod" | "paymentStatus">) {
  return order.paymentMethod === "CashOnDelivery" && order.paymentStatus === "Pending"
    ? "Thu khi giao hàng"
    : paymentStatusLabel[order.paymentStatus];
}

export const ORDER_TABS = ["all", "Pending", "Confirmed", "Shipping", "Delivered", "Cancelled"] as const;
export type OrderTab = (typeof ORDER_TABS)[number];
