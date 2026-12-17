"use server";

import { bookstoreApiUrl } from "@/lib/api/config";
import { getAccessToken, requireRole } from "@/lib/auth/dal";

export type AccountAddress = {
  id: number;
  isDefault: boolean;
  recipientName: string;
  recipientPhone: string;
  street: string;
  ward: string;
  district: string;
  city: string;
  createdAt: string;
  updatedAt: string | null;
};

export type AccountOrder = {
  id: number;
  shippingFee: number;
  totalAmount: number;
  totalItems: number;
  firstBookTitle: string;
  firstBookImageUrl: string;
  status: "Pending" | "Confirmed" | "Shipping" | "Delivered" | "Cancelled";
  paymentMethod: "CashOnDelivery" | "CreditCard";
  paymentStatus: "Pending" | "Paid" | "Failed" | "Refunded";
  createdAt: string;
  updatedAt: string | null;
};

type PagedResult<T> = {
  items: T[];
  pageNumber: number;
  totalCount: number;
  totalPages: number;
};

async function getCustomerToken(): Promise<string | null> {
  await requireRole(["customer"], "/account");
  return getAccessToken();
}

export async function getMyAddresses(): Promise<AccountAddress[]> {
  const token = await getCustomerToken();
  if (!token) return [];

  const response = await fetch(`${bookstoreApiUrl}/api/v1/addresses/me`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!response.ok) return [];
  return response.json();
}

export async function getMyOrders(): Promise<AccountOrder[]> {
  const token = await getCustomerToken();
  if (!token) return [];

  const response = await fetch(
    `${bookstoreApiUrl}/api/v1/orders?pageNumber=1&pageSize=20&sortBy=CreatedAt&sortOrder=Descending`,
    {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    },
  );
  if (!response.ok) return [];

  const result: PagedResult<AccountOrder> = await response.json();
  return result.items;
}
