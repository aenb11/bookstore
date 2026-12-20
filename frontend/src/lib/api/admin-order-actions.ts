"use server";

import { bookstoreApiUrl } from "@/lib/api/config";
import type { OrderDetail } from "@/lib/api/order-actions";
import { getAccessToken, requireRole } from "@/lib/auth/dal";
import { ADMIN_AREA_ROLES } from "@/lib/auth/roles";

export type OrderStatusValue = OrderDetail["status"];
export type PaymentStatusValue = OrderDetail["paymentStatus"];

export type AdminOrderSummary = {
  id: number;
  accountId: number;
  customerEmail: string;
  recipientName: string;
  recipientPhone: string;
  city: string;
  shippingFee: number;
  totalAmount: number;
  totalItems: number;
  status: OrderStatusValue;
  paymentMethod: OrderDetail["paymentMethod"];
  paymentStatus: PaymentStatusValue;
  createdAt: string;
  updatedAt: string | null;
};

export type AdminOrderDetail = OrderDetail & { accountId: number; customerEmail: string };

export type PagedResult<T> = { items: T[]; pageNumber: number; totalCount: number; totalPages: number };

export type AdminOrderQuery = { status?: OrderStatusValue; keyword?: string; page?: number; pageSize?: number };

export type AdminActionResult<T = undefined> = { ok: true; data: T } | { ok: false; error: string };

async function adminToken(): Promise<string> {
  await requireRole(ADMIN_AREA_ROLES, "/admin/orders");
  const token = await getAccessToken();
  if (!token) throw new Error("Your session has expired. Please sign in again.");
  return token;
}

async function responseError(response: Response): Promise<string> {
  const body = await response.text();
  try {
    const problem: unknown = JSON.parse(body);
    if (typeof problem === "object" && problem !== null) {
      if ("detail" in problem && typeof problem.detail === "string") return problem.detail;
      if ("title" in problem && typeof problem.title === "string") return problem.title;
    }
  } catch {
    // Not JSON: fall through to the raw body.
  }
  return body || `${response.status} ${response.statusText}`;
}

async function api(path: string, init: RequestInit = {}): Promise<Response> {
  const token = await adminToken();
  return fetch(`${bookstoreApiUrl}/api/v1/management/orders${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(init.body ? { "Content-Type": "application/json" } : {}),
    },
    cache: "no-store",
  });
}

export async function listAdminOrders(query: AdminOrderQuery): Promise<PagedResult<AdminOrderSummary>> {
  const params = new URLSearchParams({
    pageNumber: String(query.page ?? 1),
    pageSize: String(query.pageSize ?? 10),
    sortBy: "CreatedAt",
    sortOrder: "Descending",
  });
  if (query.status) params.set("status", query.status);
  if (query.keyword) {
    // An order code like "#25" or "25" searches by id; anything else by name, phone, email or city.
    const id = query.keyword.replace(/^#/, "");
    if (/^\d+$/.test(id)) params.set("id", id);
    else params.set("keyword", query.keyword);
  }

  const response = await api(`?${params}`);
  if (!response.ok) throw new Error(`Loading orders failed (${response.status}): ${await responseError(response)}`);
  return response.json();
}

export async function getAdminOrder(orderId: number): Promise<AdminActionResult<AdminOrderDetail>> {
  const response = await api(`/${orderId}`);
  if (!response.ok) return { ok: false, error: await responseError(response) };
  return { ok: true, data: await response.json() };
}

export async function updateAdminOrderStatus(
  orderId: number,
  status: OrderStatusValue,
): Promise<AdminActionResult> {
  const response = await api(`/${orderId}/status`, { method: "PATCH", body: JSON.stringify({ status }) });
  if (!response.ok) return { ok: false, error: await responseError(response) };
  return { ok: true, data: undefined };
}

export async function updateAdminPaymentStatus(
  orderId: number,
  paymentStatus: PaymentStatusValue,
): Promise<AdminActionResult> {
  const response = await api(`/${orderId}/payment-status`, {
    method: "PATCH",
    body: JSON.stringify({ paymentStatus }),
  });
  if (!response.ok) return { ok: false, error: await responseError(response) };
  return { ok: true, data: undefined };
}
