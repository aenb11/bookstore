"use client";

import { useEffect } from "react";
import { cart } from "@/lib/cart-store";

/** The backend removes ordered items from the cart; resync the client copy once the order is placed. */
export function ClearCart() {
  useEffect(() => {
    void cart.refresh();
  }, []);
  return null;
}
