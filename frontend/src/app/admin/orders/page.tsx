import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { listAdminOrders, type OrderStatusValue } from "@/lib/api/admin-order-actions";
import { ORDER_TABS } from "@/lib/order-labels";
import { OrdersTable } from "./orders-table";

export const metadata: Metadata = { title: "Đơn hàng" };

type OrdersParams = { status?: string; q?: string; page?: string };

export default function AdminOrdersPage({ searchParams }: { searchParams: Promise<OrdersParams> }) {
  return (
    <>
      <PageHeader title="Đơn hàng" description="Theo dõi và xử lý đơn hàng của khách." />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <OrdersContent searchParams={searchParams} />
      </Suspense>
    </>
  );
}

async function OrdersContent({ searchParams }: { searchParams: Promise<OrdersParams> }) {
  const params = await searchParams;
  const status = ORDER_TABS.find((tab) => tab === params.status) as OrderStatusValue | undefined;
  const keyword = params.q?.trim() || undefined;
  const page = Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1);

  let result: Awaited<ReturnType<typeof listAdminOrders>>;
  let counts: number[];
  try {
    [result, ...counts] = await Promise.all([
      listAdminOrders({ status, keyword, page }),
      ...ORDER_TABS.map((tab) =>
        listAdminOrders({ status: tab === "all" ? undefined : tab, keyword, pageSize: 1 }).then((r) => r.totalCount),
      ),
    ]);
  } catch (error) {
    return (
      <p role="alert" className="rounded-xl border border-dashed p-10 text-center text-sm text-destructive">
        {error instanceof Error ? error.message : "Không tải được danh sách đơn hàng."}
      </p>
    );
  }

  return (
    <OrdersTable
      result={result}
      status={status ?? "all"}
      keyword={keyword ?? ""}
      counts={Object.fromEntries(ORDER_TABS.map((tab, i) => [tab, counts[i]]))}
    />
  );
}
