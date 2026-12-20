"use server";

import { bookstoreApiUrl } from "@/lib/api/config";
import { getAccessToken, requireRole } from "@/lib/auth/dal";

export type PaymentMethod = "CashOnDelivery" | "CreditCard";

export type PlaceOrderInput = {
  recipientName: string;
  recipientPhone: string;
  street: string;
  ward: string;
  district: string;
  city: string;
  paymentMethod: PaymentMethod;
  items: { bookId: string; quantity: number }[];
};

export type PlaceOrderResult =
  | { ok: true; orderId: number; paymentSignature: string | null }
  | { ok: false; error: string };

export type ActionResult = { ok: true } | { ok: false; error: string };

export type OrderDetail = {
  id: number;
  recipientName: string;
  recipientPhone: string;
  street: string;
  ward: string;
  district: string;
  city: string;
  subtotal: number;
  totalDiscount: number;
  shippingFee: number;
  totalAmount: number;
  status: "Pending" | "Confirmed" | "Shipping" | "Delivered" | "Cancelled";
  paymentMethod: PaymentMethod;
  paymentStatus: "Pending" | "Paid" | "Failed" | "Refunded";
  createdAt: string;
  updatedAt: string | null;
  items: {
    bookId: number;
    bookTitle: string;
    bookImageUrl: string | null;
    quantity: number;
    listPrice: number;
    salePrice: number;
  }[];
};

type OrderCreateResponse = { id: number; paymentSignature: string };

async function responseError(response: Response, action: string): Promise<string> {
  const body = await response.text();
  let message = body || `${response.status} ${response.statusText}`;

  try {
    const problem: unknown = JSON.parse(body);
    if (typeof problem === "object" && problem !== null) {
      if ("errors" in problem && typeof problem.errors === "object" && problem.errors !== null) {
        const first = Object.values(problem.errors).flat()[0];
        if (typeof first === "string") message = first;
      } else if ("detail" in problem && typeof problem.detail === "string") message = problem.detail;
      else if ("title" in problem && typeof problem.title === "string") message = problem.title;
    }
  } catch {
    // Keep the response body as the error when it is not JSON.
  }

  return `${action} failed (${response.status}): ${message}`;
}

async function customerToken(returnTo: string): Promise<string | null> {
  await requireRole(["customer"], returnTo);
  return getAccessToken();
}

const expired = { ok: false as const, error: "Your session has expired. Please sign in again." };

/** Creates the order from the cart. Card orders come back unpaid, with the signature the mock gateway needs. */
export async function placeOrder(input: PlaceOrderInput): Promise<PlaceOrderResult> {
  const token = await customerToken("/checkout");
  if (!token) return expired;

  const items = input.items.map((item) => ({ bookId: Number(item.bookId), quantity: item.quantity }));
  if (items.length === 0 || items.some((i) => !Number.isSafeInteger(i.bookId) || i.bookId < 1)) {
    return { ok: false, error: "Invalid order items." };
  }

  const response = await fetch(`${bookstoreApiUrl}/api/v1/orders`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      recipientName: input.recipientName.trim(),
      recipientPhone: input.recipientPhone.replace(/\s+/g, ""),
      street: input.street.trim(),
      ward: input.ward.trim(),
      district: input.district.trim(),
      city: input.city.trim(),
      paymentMethod: input.paymentMethod,
      items,
      fromCart: true,
    }),
    cache: "no-store",
  });
  if (!response.ok) return { ok: false, error: await responseError(response, "Placing order") };

  const order: OrderCreateResponse = await response.json();
  return {
    ok: true,
    orderId: order.id,
    paymentSignature: input.paymentMethod === "CreditCard" ? order.paymentSignature : null,
  };
}

// WARN: mock payment gateway — local development/testing only.
export async function payOrder(orderId: number, paymentSignature: string): Promise<ActionResult> {
  const token = await customerToken(`/account/orders/${orderId}`);
  if (!token) return expired;

  const response = await fetch(`${bookstoreApiUrl}/api/v1/orders/mock-payment`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({ id: orderId, paymentSignature }),
    cache: "no-store",
  });
  if (!response.ok) return { ok: false, error: await responseError(response, "Payment") };
  return { ok: true };
}

export async function cancelOrder(orderId: number): Promise<ActionResult> {
  const token = await customerToken(`/account/orders/${orderId}`);
  if (!token) return expired;

  const response = await fetch(`${bookstoreApiUrl}/api/v1/orders/${orderId}/cancel`, {
    method: "PATCH",
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!response.ok) return { ok: false, error: await responseError(response, "Cancelling order") };
  return { ok: true };
}

/** Returns null when the order does not exist or belongs to someone else. */
export async function getMyOrder(orderId: number): Promise<OrderDetail | null> {
  const token = await customerToken(`/account/orders/${orderId}`);
  if (!token) return null;

  const response = await fetch(`${bookstoreApiUrl}/api/v1/orders/${orderId}`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(await responseError(response, "Loading order"));
  return response.json();
}
