"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { toast } from "sonner";
import { BookCover } from "@/components/book/book-cover";
import { OrderStatusBadge } from "@/components/order-status-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Separator } from "@/components/ui/separator";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  getAdminOrder,
  updateAdminOrderStatus,
  updateAdminPaymentStatus,
  type AdminOrderDetail,
  type AdminOrderSummary,
  type OrderStatusValue,
  type PagedResult,
  type PaymentStatusValue,
} from "@/lib/api/admin-order-actions";
import { formatDate, formatVND } from "@/lib/format";
import { orderStatusLabel } from "@/lib/mock-data";
import {
  ORDER_TABS,
  paymentMethodShortLabel,
  paymentStatusText,
  toOrderStatus,
  type OrderTab,
} from "@/lib/order-labels";

function paymentTextClass(order: Pick<AdminOrderSummary, "paymentMethod" | "paymentStatus" | "status">) {
  if (order.paymentStatus === "Paid") return "text-emerald-700";
  if (order.paymentStatus === "Failed") return "text-destructive";
  if (order.paymentMethod === "CreditCard" && order.paymentStatus === "Pending" && order.status !== "Cancelled")
    return "text-amber-700";
  return "text-muted-foreground";
}

export function OrdersTable({
  result,
  status,
  keyword,
  counts,
}: {
  result: PagedResult<AdminOrderSummary>;
  status: OrderTab;
  keyword: string;
  counts: Record<string, number>;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [navigating, startNavigating] = useTransition();
  const [search, setSearch] = useState(keyword);
  const [selectedId, setSelectedId] = useState<number | null>(null);

  function navigate(changes: Record<string, string | null>) {
    const params = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(changes)) {
      if (value) params.set(key, value);
      else params.delete(key);
    }
    startNavigating(() => router.push(params.size ? `${pathname}?${params}` : pathname));
  }

  return (
    <>
      <div className="flex flex-col-reverse gap-4 border-b lg:flex-row lg:items-end lg:justify-between">
        <Tabs value={status} onValueChange={(value) => navigate({ status: value === "all" ? null : value, page: null })}>
          <TabsList variant="line" className="h-auto max-w-full gap-6 overflow-x-auto p-0 [scrollbar-width:none]">
            {ORDER_TABS.map((tab) => (
              <TabsTrigger key={tab} value={tab} className="h-auto flex-none px-0 pt-1 pb-3 group-data-horizontal/tabs:after:-bottom-px">
                {tab === "all" ? "Tất cả" : orderStatusLabel[toOrderStatus(tab)]}
                <span className="text-xs font-normal text-muted-foreground tabular-nums">{counts[tab]}</span>
              </TabsTrigger>
            ))}
          </TabsList>
        </Tabs>
        <form
          className="relative w-full lg:mb-3 lg:w-72"
          onSubmit={(event) => {
            event.preventDefault();
            navigate({ q: search.trim() || null, page: null });
          }}
        >
          <Search className="absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Mã đơn, tên, SĐT, email, tỉnh..."
            aria-label="Tìm đơn hàng"
            className="pl-8"
          />
        </form>
      </div>

      <Card className="gap-0 py-0" aria-busy={navigating}>
        <Table className={navigating ? "opacity-60" : undefined}>
          <TableHeader>
            <TableRow>
              <TableHead className="pl-4">Mã đơn</TableHead>
              <TableHead>Khách hàng</TableHead>
              <TableHead className="hidden md:table-cell">Ngày đặt</TableHead>
              <TableHead className="hidden lg:table-cell">Thanh toán</TableHead>
              <TableHead>Trạng thái</TableHead>
              <TableHead className="text-right">Tổng tiền</TableHead>
              <TableHead className="pr-4">
                <span className="sr-only">Chi tiết</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {result.items.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="h-24 text-center text-muted-foreground">
                  Không có đơn hàng nào.
                </TableCell>
              </TableRow>
            ) : (
              result.items.map((order) => (
                <TableRow key={order.id}>
                  <TableCell className="pl-4 font-medium">#{order.id}</TableCell>
                  <TableCell>
                    <p>{order.recipientName}</p>
                    <p className="text-xs text-muted-foreground">{order.customerEmail}</p>
                  </TableCell>
                  <TableCell className="hidden md:table-cell">{formatDate(order.createdAt)}</TableCell>
                  <TableCell className="hidden lg:table-cell">
                    <span className="text-muted-foreground">{paymentMethodShortLabel[order.paymentMethod]} · </span>
                    <span className={paymentTextClass(order)}>{paymentStatusText(order).toLowerCase()}</span>
                  </TableCell>
                  <TableCell>
                    <OrderStatusBadge status={toOrderStatus(order.status)} />
                  </TableCell>
                  <TableCell className="text-right font-medium">{formatVND(order.totalAmount)}</TableCell>
                  <TableCell className="pr-4 text-right">
                    <Button variant="outline" size="sm" onClick={() => setSelectedId(order.id)}>
                      Chi tiết
                    </Button>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </Card>

      {result.totalPages > 1 ? (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            Trang {result.pageNumber} / {result.totalPages} · {result.totalCount} đơn
          </span>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={result.pageNumber <= 1 || navigating}
              onClick={() => navigate({ page: String(result.pageNumber - 1) })}
            >
              Trước
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={result.pageNumber >= result.totalPages || navigating}
              onClick={() => navigate({ page: String(result.pageNumber + 1) })}
            >
              Sau
            </Button>
          </div>
        </div>
      ) : null}

      <Sheet open={selectedId !== null} onOpenChange={(open) => !open && setSelectedId(null)}>
        <SheetContent className="w-full sm:max-w-md">
          {selectedId !== null && <OrderDetailPanel key={selectedId} orderId={selectedId} />}
        </SheetContent>
      </Sheet>
    </>
  );
}

type Action =
  | { kind: "status"; to: OrderStatusValue; label: string; variant?: "outline" }
  | { kind: "payment"; to: PaymentStatusValue; label: string; variant?: "outline" };

/** Mirrors the backend's allowed transitions so only valid actions are offered. */
function availableActions(order: AdminOrderDetail): Action[] {
  const actions: Action[] = [];
  const unpaidCard = order.paymentMethod === "CreditCard" && order.paymentStatus !== "Paid";

  if (order.paymentStatus === "Pending" && order.status !== "Cancelled" && order.paymentMethod === "CreditCard") {
    actions.push({ kind: "payment", to: "Paid", label: "Đã thanh toán" });
    actions.push({ kind: "payment", to: "Failed", label: "Thanh toán lỗi", variant: "outline" });
  }
  if (order.status === "Pending" && !unpaidCard) actions.push({ kind: "status", to: "Confirmed", label: "Xác nhận" });
  if (order.status === "Confirmed") actions.push({ kind: "status", to: "Shipping", label: "Giao hàng" });
  if (order.status === "Shipping") actions.push({ kind: "status", to: "Delivered", label: "Đã giao" });
  if (order.status === "Pending" || order.status === "Confirmed")
    actions.push({ kind: "status", to: "Cancelled", label: "Hủy đơn", variant: "outline" });
  if (order.status === "Cancelled" && order.paymentStatus === "Paid")
    actions.push({ kind: "payment", to: "Refunded", label: "Đã hoàn tiền" });
  return actions;
}

function OrderDetailPanel({ orderId }: { orderId: number }) {
  const router = useRouter();
  const [order, setOrder] = useState<AdminOrderDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startPending] = useTransition();

  useEffect(() => {
    let active = true;
    void getAdminOrder(orderId).then((result) => {
      if (!active) return;
      if (result.ok) setOrder(result.data);
      else setError(result.error);
    });
    return () => {
      active = false;
    };
  }, [orderId]);

  function run(action: Action) {
    startPending(async () => {
      const result =
        action.kind === "status"
          ? await updateAdminOrderStatus(orderId, action.to)
          : await updateAdminPaymentStatus(orderId, action.to);
      if (!result.ok) {
        toast.error(result.error);
        return;
      }
      const fresh = await getAdminOrder(orderId);
      if (fresh.ok) setOrder(fresh.data);
      toast.success(`Đã cập nhật đơn #${orderId}.`);
      router.refresh();
    });
  }

  if (error) {
    return (
      <SheetHeader>
        <SheetTitle className="font-heading text-xl">Đơn #{orderId}</SheetTitle>
        <SheetDescription className="text-destructive">{error}</SheetDescription>
      </SheetHeader>
    );
  }

  if (!order) {
    return (
      <div className="space-y-4 p-4">
        <SheetTitle className="sr-only">Đơn #{orderId}</SheetTitle>
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-24" />
        <Skeleton className="h-40" />
      </div>
    );
  }

  const actions = availableActions(order);

  return (
    <>
      <SheetHeader>
        <SheetTitle className="font-heading text-xl">Đơn #{order.id}</SheetTitle>
        <SheetDescription>Đặt ngày {formatDate(order.createdAt)}</SheetDescription>
        <div>
          <OrderStatusBadge status={toOrderStatus(order.status)} />
        </div>
      </SheetHeader>
      <div className="flex-1 space-y-6 overflow-y-auto px-4 text-sm">
        <section className="space-y-1">
          <h3 className="font-sans font-semibold">Khách hàng</h3>
          <p>{order.recipientName}</p>
          <p className="text-muted-foreground">
            {order.recipientPhone} · {order.customerEmail}
          </p>
          <p className="text-muted-foreground">
            {order.street}, {order.ward}, {order.district}, {order.city}
          </p>
        </section>
        <Separator />
        <section className="space-y-3">
          <h3 className="font-sans font-semibold">Sản phẩm</h3>
          <ul className="space-y-3">
            {order.items.map((item) => (
              <li key={item.bookId} className="flex items-center gap-3">
                <div className="w-10 shrink-0">
                  <BookCover
                    book={{ id: String(item.bookId), title: item.bookTitle, thumbnailUrl: item.bookImageUrl ?? undefined }}
                    size="xs"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{item.bookTitle}</p>
                  <p className="text-muted-foreground">
                    {item.quantity} × {formatVND(item.salePrice)}
                  </p>
                </div>
                <span className="font-medium">{formatVND(item.quantity * item.salePrice)}</span>
              </li>
            ))}
          </ul>
        </section>
        <Separator />
        <dl className="space-y-2">
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Tạm tính</dt>
            <dd>{formatVND(order.subtotal)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Phí vận chuyển</dt>
            <dd>{order.shippingFee === 0 ? "Miễn phí" : formatVND(order.shippingFee)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-muted-foreground">Thanh toán</dt>
            <dd>
              {paymentMethodShortLabel[order.paymentMethod]} ·{" "}
              <span className={paymentTextClass(order)}>{paymentStatusText(order).toLowerCase()}</span>
            </dd>
          </div>
          <div className="flex justify-between text-base font-semibold">
            <dt>Tổng cộng</dt>
            <dd className="text-primary">{formatVND(order.totalAmount)}</dd>
          </div>
        </dl>
        {order.status === "Pending" && order.paymentMethod === "CreditCard" && order.paymentStatus !== "Paid" ? (
          <p className="text-xs text-muted-foreground">Đơn thanh toán online chỉ xác nhận được sau khi đã thanh toán.</p>
        ) : null}
      </div>
      {actions.length > 0 ? (
        <SheetFooter className="flex-row flex-wrap border-t">
          {actions.map((action) => (
            <Button
              key={`${action.kind}-${action.to}`}
              variant={action.variant ?? "default"}
              className="flex-1"
              disabled={pending}
              onClick={() => run(action)}
            >
              {action.label}
            </Button>
          ))}
        </SheetFooter>
      ) : null}
    </>
  );
}
