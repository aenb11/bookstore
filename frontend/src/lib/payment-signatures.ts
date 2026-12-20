import { useSyncExternalStore } from "react";

// WARN: mock payment only. The backend returns an order's payment signature once, when the order is
// created; it is kept in localStorage so an unpaid card order can be paid later from this browser.

const STORAGE_KEY = "bookstore_payment_signatures";

function read(): Record<string, string> {
  if (typeof window === "undefined") return {};
  try {
    const parsed: unknown = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "{}");
    return typeof parsed === "object" && parsed !== null ? (parsed as Record<string, string>) : {};
  } catch {
    return {};
  }
}

function write(signatures: Record<string, string>) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(signatures));
}

export function savePaymentSignature(orderId: number, signature: string) {
  write({ ...read(), [orderId]: signature });
}

export function getPaymentSignature(orderId: number): string | null {
  return read()[orderId] ?? null;
}

export function removePaymentSignature(orderId: number) {
  const signatures = read();
  delete signatures[orderId];
  write(signatures);
}

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

/** The stored signature; `undefined` while rendering on the server, `null` when this browser has none. */
export function usePaymentSignature(orderId: number): string | null | undefined {
  return useSyncExternalStore(
    subscribe,
    () => getPaymentSignature(orderId),
    () => undefined,
  );
}
