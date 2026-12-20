"use client";

import { useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { payOrder } from "@/lib/api/order-actions";
import { formatVND } from "@/lib/format";
import { removePaymentSignature, usePaymentSignature } from "@/lib/payment-signatures";

/** Fake card gateway: card details are not sent anywhere, paying settles the order through the backend mock. */
export function MockGateway({
  orderId,
  amount,
  recipientName,
}: {
  orderId: number;
  amount: number;
  recipientName: string;
}) {
  const router = useRouter();
  const [paying, startPaying] = useTransition();
  const signature = usePaymentSignature(orderId);

  if (signature === null) {
    return (
      <Card className="mx-auto max-w-md text-center">
        <CardHeader>
          <CardTitle className="font-heading text-xl">Không thể thanh toán đơn #{orderId}</CardTitle>
          <CardDescription>
            Trình duyệt này không lưu thông tin thanh toán của đơn hàng (đơn được đặt trên thiết bị khác hoặc dữ liệu
            trình duyệt đã bị xóa).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button asChild>
            <Link href={`/account/orders/${orderId}`}>Xem đơn hàng</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="mx-auto max-w-md">
      <CardHeader>
        <CardDescription>Đơn #{orderId}</CardDescription>
        <CardTitle className="font-heading text-3xl">{formatVND(amount)}</CardTitle>
      </CardHeader>
      <CardContent>
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            if (!signature) return;
            startPaying(async () => {
              const result = await payOrder(orderId, signature);
              if (!result.ok) {
                toast.error(result.error);
                return;
              }
              removePaymentSignature(orderId);
              router.push(`/checkout/success?order=${orderId}&paid=1`);
            });
          }}
        >
          <div className="space-y-2">
            <Label htmlFor="card-number">Số thẻ</Label>
            <Input
              id="card-number"
              inputMode="numeric"
              autoComplete="off"
              required
              defaultValue="4111 1111 1111 1111"
              pattern="[\d ]{12,23}"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="card-name">Tên chủ thẻ</Label>
            <Input id="card-name" autoComplete="off" required defaultValue={recipientName.toUpperCase()} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="card-expiry">Ngày hết hạn</Label>
              <Input id="card-expiry" autoComplete="off" required defaultValue="12/30" pattern="\d{2}/\d{2}" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="card-cvc">CVC</Label>
              <Input id="card-cvc" autoComplete="off" required defaultValue="123" pattern="\d{3,4}" />
            </div>
          </div>
          <Button type="submit" size="lg" className="h-11 w-full" disabled={paying || signature === undefined}>
            {paying ? "Đang thanh toán..." : "Thanh toán"}
          </Button>
          <Button asChild type="button" variant="ghost" className="w-full" disabled={paying}>
            <Link href={`/account/orders/${orderId}`}>Để sau</Link>
          </Button>
        </form>
        <p className="mt-6 text-center text-xs text-muted-foreground">Thanh toán thử nghiệm, không trừ tiền thật.</p>
      </CardContent>
    </Card>
  );
}
