"use client";

import { useEffect, useSyncExternalStore } from "react";
import {
  addCartItem,
  clearCartItems,
  getCartItems,
  removeCartItem,
  updateCartItem,
  type CartItem,
} from "@/lib/api/cart-actions";

export type { CartItem } from "@/lib/api/cart-actions";

type CartState = {
  items: CartItem[];
  loading: boolean;
  error: string | null;
};

const EMPTY_STATE: CartState = { items: [], loading: false, error: null };
let state = EMPTY_STATE;
let loaded = false;
let refreshPromise: Promise<void> | null = null;
let mutationQueue: Promise<void> = Promise.resolve();
let revision = 0;
const listeners = new Set<() => void>();

function publish(next: CartState) {
  state = next;
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return state;
}

function applyMutation(
  action: () => Promise<{ ok: true; data: CartItem[] } | { ok: false; error: string }>,
) {
  revision += 1;
  const mutation = mutationQueue.then(async () => {
    const result = await action();
    if (!result.ok) {
      loaded = false;
      publish({ ...state, loading: false, error: result.error });
      throw new Error(result.error);
    }

    loaded = true;
    publish({ items: result.data, loading: false, error: null });
  });
  mutationQueue = mutation.catch(() => undefined);
  return mutation;
}

export const cart = {
  refresh(): Promise<void> {
    if (loaded) return Promise.resolve();
    if (refreshPromise) return refreshPromise;

    publish({ ...state, loading: true, error: null });
    const refreshRevision = revision;
    refreshPromise = getCartItems()
      .then((result) => {
        if (refreshRevision !== revision) return;
        if (result.ok) {
          loaded = true;
          publish({ items: result.data, loading: false, error: null });
        } else {
          publish({ ...state, loading: false, error: result.error });
        }
      })
      .catch((error: unknown) => {
        if (refreshRevision !== revision) return;
        const message = error instanceof Error ? error.message : "Unable to load your cart.";
        publish({ ...state, loading: false, error: message });
      })
      .finally(() => {
        refreshPromise = null;
      });

    return refreshPromise;
  },
  add(bookId: string, quantity = 1) {
    return applyMutation(() => addCartItem(bookId, quantity));
  },
  setQuantity(bookId: string, quantity: number) {
    if (quantity <= 0) return applyMutation(() => removeCartItem(bookId));
    return applyMutation(() => updateCartItem(bookId, quantity));
  },
  remove(bookId: string) {
    return applyMutation(() => removeCartItem(bookId));
  },
  clear() {
    return applyMutation(() => clearCartItems());
  },
};

export function useCart() {
  const current = useSyncExternalStore(subscribe, getSnapshot, () => EMPTY_STATE);
  useEffect(() => {
    void cart.refresh();
  }, []);
  return current;
}
