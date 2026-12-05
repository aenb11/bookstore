"use client";

import { useEffect } from "react";
import { toast } from "sonner";
import { cart } from "@/lib/cart-store";

/** Empties the cart once the order is placed (done here to avoid flashing an empty checkout). */
export function ClearCart() {
  useEffect(() => {
    void cart.clear().catch((error: unknown) => {
      toast.error(error instanceof Error ? error.message : "Unable to clear your cart.");
    });
  }, []);
  return null;
}
