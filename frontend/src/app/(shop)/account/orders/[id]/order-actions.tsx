"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { cancelOrder, type OrderDetail } from "@/lib/api/order-actions";
import { awaitsOnlinePayment } from "@/lib/order-labels";
import { removePaymentSignature, usePaymentSignature } from "@/lib/payment-signatures";

export function OrderActions({ order }: { order: OrderDetail }) {
  const router = useRouter();
  const [cancelling, startCancelling] = useTransition();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const needsPayment = awaitsOnlinePayment(order);
  const cancellable = order.status === "Pending" || order.status === "Confirmed";

  const signature = usePaymentSignature(order.id);
  const canPayHere = needsPayment && typeof signature === "string";

  if (!needsPayment && !cancellable) return null;

  return (
    <div className="flex flex-wrap items-center gap-3">
      {needsPayment ? (
        canPayHere ? (
          <Button asChild>
            <Link href={`/checkout/pay/${order.id}`}>
              Thanh toán ngay
            </Link>
          </Button>
        ) : signature === null ? (
          <p className="text-sm text-muted-foreground">Chỉ thanh toán được trên trình duyệt đã đặt đơn.</p>
        ) : null
      ) : null}
      {cancellable ? (
        <Dialog open={confirmOpen} onOpenChange={setConfirmOpen}>
          <DialogTrigger asChild>
            <Button variant="ghost" className="text-muted-foreground" disabled={cancelling}>
              {cancelling ? "Đang hủy..." : "Hủy đơn"}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Hủy đơn hàng #{order.id}?</DialogTitle>
              <DialogDescription>
                {order.paymentStatus === "Paid"
                  ? "Đơn đã thanh toán sẽ được hoàn tiền. Không thể hoàn tác thao tác này."
                  : "Không thể hoàn tác thao tác này."}
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <DialogClose asChild>
                <Button variant="outline">Giữ đơn</Button>
              </DialogClose>
              <Button
                variant="destructive"
                disabled={cancelling}
                onClick={() =>
                  startCancelling(async () => {
                    const result = await cancelOrder(order.id);
                    if (!result.ok) {
                      toast.error(result.error);
                      return;
                    }
                    setConfirmOpen(false);
                    removePaymentSignature(order.id);
                    toast.success(`Đã hủy đơn #${order.id}.`);
                    router.refresh();
                  })
                }
              >
                Hủy đơn
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      ) : null}
    </div>
  );
}
