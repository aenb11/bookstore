import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookCover } from "@/components/book/book-cover";
import { OrderStatusBadge } from "@/components/order-status-badge";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { getMyOrder } from "@/lib/api/order-actions";
import { formatDate, formatVND } from "@/lib/format";
import { awaitsOnlinePayment, paymentMethodLabel, paymentStatusText, toOrderStatus } from "@/lib/order-labels";
import { OrderActions } from "./order-actions";

export const metadata: Metadata = { title: "Chi tiết đơn hàng" };

export default function OrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <div className="container-page max-w-4xl py-10">
      <Link href="/account#orders" className="text-sm text-muted-foreground hover:text-foreground">
        ← Đơn hàng của tôi
      </Link>
      <Suspense fallback={<Skeleton className="mt-6 h-96" />}>
        <OrderDetailContent params={params} />
      </Suspense>
    </div>
  );
}

async function OrderDetailContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^\d+$/.test(id)) notFound();
  const order = await getMyOrder(Number(id));
  if (!order) notFound();

  return (
    <>
      <div className="mt-4 mb-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-semibold sm:text-4xl">Đơn #{order.id}</h1>
          <div className="mt-2 flex items-center gap-3 text-sm text-muted-foreground">
            <OrderStatusBadge status={toOrderStatus(order.status)} />
            <span>Đặt ngày {formatDate(order.createdAt)}</span>
          </div>
        </div>
        <OrderActions order={order} />
      </div>

      <div className="grid gap-10 md:grid-cols-[1fr_280px]">
        <section>
          <h2 className="mb-3 font-sans text-sm font-semibold">Sản phẩm</h2>
          <ul className="divide-y border-y">
            {order.items.map((item) => (
              <li key={item.bookId} className="flex items-center gap-4 py-4">
                <Link href={`/books/${item.bookId}`} className="w-12 shrink-0">
                  <BookCover
                    book={{ id: String(item.bookId), title: item.bookTitle, thumbnailUrl: item.bookImageUrl ?? undefined }}
                    size="xs"
                  />
                </Link>
                <div className="min-w-0 flex-1 text-sm">
                  <Link href={`/books/${item.bookId}`} className="line-clamp-2 hover:underline">
                    {item.bookTitle}
                  </Link>
                  <p className="mt-0.5 text-muted-foreground">
                    {item.quantity} × {formatVND(item.salePrice)}
                  </p>
                </div>
                <span className="text-sm font-medium">{formatVND(item.salePrice * item.quantity)}</span>
              </li>
            ))}
          </ul>

          <dl className="mt-4 ml-auto max-w-xs space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Tạm tính</dt>
              <dd>{formatVND(order.subtotal)}</dd>
            </div>
            {order.totalDiscount > 0 ? (
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Giảm giá</dt>
                <dd>-{formatVND(order.totalDiscount)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Phí vận chuyển</dt>
              <dd>{order.shippingFee === 0 ? "Miễn phí" : formatVND(order.shippingFee)}</dd>
            </div>
            <Separator />
            <div className="flex justify-between font-semibold">
              <dt>Tổng cộng</dt>
              <dd>{formatVND(order.totalAmount)}</dd>
            </div>
          </dl>
        </section>

        <aside className="space-y-8 text-sm">
          <section className="space-y-1">
            <h2 className="mb-2 font-sans font-semibold">Giao đến</h2>
            <p>{order.recipientName}</p>
            <p className="text-muted-foreground">{order.recipientPhone}</p>
            <p className="text-muted-foreground">
              {order.street}, {order.ward}, {order.district}, {order.city}
            </p>
          </section>
          <section className="space-y-1">
            <h2 className="mb-2 font-sans font-semibold">Thanh toán</h2>
            <p>{paymentMethodLabel[order.paymentMethod]}</p>
            <p
              className={
                awaitsOnlinePayment(order)
                  ? "text-amber-700"
                  : order.paymentStatus === "Paid"
                    ? "text-emerald-700"
                    : "text-muted-foreground"
              }
            >
              {paymentStatusText(order)}
            </p>
          </section>
        </aside>
      </div>
    </>
  );
}
