import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getMyOrder } from "@/lib/api/order-actions";
import { awaitsOnlinePayment, paymentStatusLabel } from "@/lib/order-labels";
import { MockGateway } from "./mock-gateway";

export const metadata: Metadata = { title: "Cổng thanh toán" };

export default function PayPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="container-page py-10">
      <Suspense fallback={<Skeleton className="mx-auto h-[28rem] max-w-md" />}>
        <PayContent params={params} />
      </Suspense>
    </div>
  );
}

async function PayContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const order = await getMyOrder(Number(id));
  if (!order) notFound();

  if (!awaitsOnlinePayment(order)) {
    return (
      <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-16 text-center">
        <h1 className="text-2xl font-semibold">Đơn #{order.id} không cần thanh toán</h1>
        <p className="text-muted-foreground">
          {order.status === "Cancelled"
            ? "Đơn hàng đã bị hủy."
            : order.paymentMethod === "CashOnDelivery"
              ? "Đơn hàng thanh toán khi nhận hàng."
              : `Trạng thái thanh toán: ${paymentStatusLabel[order.paymentStatus]}.`}
        </p>
        <Button asChild>
          <Link href={`/account/orders/${order.id}`}>Xem đơn hàng</Link>
        </Button>
      </div>
    );
  }

  return <MockGateway orderId={order.id} amount={order.totalAmount} recipientName={order.recipientName} />;
}
