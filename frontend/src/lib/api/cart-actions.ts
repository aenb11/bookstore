"use server";

import { bookstoreApiUrl } from "@/lib/api/config";
import { getAccessToken, getCurrentUser, requireRole } from "@/lib/auth/dal";
import { hasAnyRole } from "@/lib/auth/roles";

export type CartItem = {
  bookId: string;
  title: string;
  coverImageUrl: string | null;
  listPrice: number;
  salePrice: number;
  stockQuantity: number;
  quantity: number;
  isAvailable: boolean;
};

export type CartActionResult<T> = { ok: true; data: T } | { ok: false; error: string };

type ApiCartItem = Omit<CartItem, "bookId"> & { bookId: number };
type ApiCart = { items: ApiCartItem[] };

function toCartItems(cart: ApiCart): CartItem[] {
  return cart.items.map((item) => ({ ...item, bookId: String(item.bookId) }));
}

async function responseError(response: Response, action: string): Promise<string> {
  const body = await response.text();
  let message = body || `${response.status} ${response.statusText}`;

  try {
    const problem: unknown = JSON.parse(body);
    if (typeof problem === "object" && problem !== null) {
      if ("detail" in problem && typeof problem.detail === "string") message = problem.detail;
      else if ("title" in problem && typeof problem.title === "string") message = problem.title;
    }
  } catch {
    // Keep the response body as the error when it is not JSON.
  }

  return `${action} failed (${response.status}): ${message}`;
}

async function getCustomerToken(returnTo: string): Promise<string> {
  await requireRole(["customer"], returnTo);
  const token = await getAccessToken();
  if (!token) throw new Error("Your session has expired. Please sign in again.");
  return token;
}

async function fetchCart(token: string): Promise<CartActionResult<CartItem[]>> {
  const response = await fetch(`${bookstoreApiUrl}/api/v1/cart`, {
    headers: { Authorization: `Bearer ${token}` },
    cache: "no-store",
  });
  if (!response.ok) return { ok: false, error: await responseError(response, "Loading cart") };

  const result: ApiCart = await response.json();
  return { ok: true, data: toCartItems(result) };
}

async function mutateCart(
  token: string,
  path: string,
  method: "POST" | "PUT" | "DELETE",
  body?: string,
): Promise<CartActionResult<CartItem[]>> {
  const response = await fetch(`${bookstoreApiUrl}/api/v1/cart${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body ? { "Content-Type": "application/json" } : {}),
    },
    body,
    cache: "no-store",
  });
  if (!response.ok) return { ok: false, error: await responseError(response, "Updating cart") };

  if (method === "DELETE" && path === "") return { ok: true, data: [] };
  return fetchCart(token);
}

function validBookId(bookId: string): number | null {
  if (!/^[1-9]\d*$/.test(bookId)) return null;
  const value = Number(bookId);
  return Number.isSafeInteger(value) ? value : null;
}

export async function getCartItems(): Promise<CartActionResult<CartItem[]>> {
  const user = await getCurrentUser();
  if (!user) return { ok: true, data: [] };
  if (!hasAnyRole(user, ["customer"])) {
    return { ok: false, error: "Only customer accounts can access the cart." };
  }

  const token = await getAccessToken();
  if (!token) return { ok: false, error: "Your session has expired. Please sign in again." };
  return fetchCart(token);
}

export async function addCartItem(
  bookId: string,
  quantity: number,
): Promise<CartActionResult<CartItem[]>> {
  const id = validBookId(bookId);
  if (id === null) return { ok: false, error: "Invalid book." };
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
    return { ok: false, error: "Quantity must be between 1 and 100." };
  }
  const token = await getCustomerToken(`/books/${id}`);
  return mutateCart(token, "/items", "POST", JSON.stringify({ bookId: id, quantity }));
}

export async function updateCartItem(
  bookId: string,
  quantity: number,
): Promise<CartActionResult<CartItem[]>> {
  const id = validBookId(bookId);
  if (id === null) return { ok: false, error: "Invalid book." };
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100) {
    return { ok: false, error: "Quantity must be between 1 and 100." };
  }
  const token = await getCustomerToken("/cart");
  return mutateCart(token, `/items/${id}`, "PUT", JSON.stringify({ quantity }));
}

export async function removeCartItem(bookId: string): Promise<CartActionResult<CartItem[]>> {
  const id = validBookId(bookId);
  if (id === null) return { ok: false, error: "Invalid book." };
  const token = await getCustomerToken("/cart");
  return mutateCart(token, `/items/${id}`, "DELETE");
}

export async function clearCartItems(): Promise<CartActionResult<CartItem[]>> {
  const token = await getCustomerToken("/cart");
  return mutateCart(token, "", "DELETE");
}
