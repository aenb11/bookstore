"use client";

import { useState } from "react";
import { ShoppingBag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { cart } from "@/lib/cart-store";
import type { Book } from "@/lib/types";

type AddToCartButtonProps = {
  book: Pick<Book, "id" | "title" | "stock">;
  quantity?: number;
  compact?: boolean;
} & Omit<React.ComponentProps<typeof Button>, "onClick">;

export function AddToCartButton({ book, quantity = 1, compact, ...props }: AddToCartButtonProps) {
  const [pending, setPending] = useState(false);
  const soldOut = book.stock === 0;

  return (
    <Button
      {...props}
      disabled={soldOut || pending || props.disabled}
      aria-label={compact ? `Thêm ${book.title} vào giỏ` : undefined}
      onClick={() => {
        setPending(true);
        void cart.add(book.id, quantity)
          .then(() => toast.success("Đã thêm vào giỏ hàng", { description: `${quantity} × ${book.title}` }))
          .catch((error: unknown) => {
            toast.error(error instanceof Error ? error.message : "Unable to add this item.");
          })
          .finally(() => setPending(false));
      }}
    >
      <ShoppingBag />
      {!compact && (soldOut ? "Hết hàng" : "Thêm vào giỏ")}
    </Button>
  );
}
