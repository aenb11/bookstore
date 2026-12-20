"use client";

import Link from "next/link";
import { usePaymentSignature } from "@/lib/payment-signatures";

/** Shown for unpaid card orders that this browser can still pay (it holds the order's mock signature). */
export function PayNowLink({ orderId }: { orderId: number }) {
  const signature = usePaymentSignature(orderId);
  if (typeof signature !== "string") return null;
  return (
    <Link href={`/checkout/pay/${orderId}`} className="ml-2 font-medium underline underline-offset-4">
      Thanh toán
    </Link>
  );
}
