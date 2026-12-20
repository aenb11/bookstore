import { Suspense } from "react";
import type { Metadata } from "next";
import { LogOut, MapPin, Package, User } from "lucide-react";
import { OrderStatusBadge } from "@/components/order-status-badge";
import { SignOutButton } from "@clerk/nextjs";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { requireUser } from "@/lib/auth/dal";
import { formatDate, formatVND, initials } from "@/lib/format";
import { EditProfileButton } from "./edit-profile-button";
import { getMyAddresses, getMyOrders } from "@/lib/api/account";
import { awaitsOnlinePayment, paymentMethodShortLabel, paymentStatusText, toOrderStatus } from "@/lib/order-labels";
import { PayNowLink } from "./pay-now-link";
import Link from "next/link";

export const metadata: Metadata = { title: "Tài khoản của tôi" };

export default function AccountPage() {
  return (
    <Suspense fallback={<AccountSkeleton />}>
      <AccountContent />
    </Suspense>
  );
}

async function AccountContent() {
  const user = await requireUser("/account");
  const [myOrders, myAddresses] = await Promise.all([getMyOrders(), getMyAddresses()]);
  const totalSpent = myOrders
    .filter((order) => order.status !== "Cancelled")
    .reduce((sum, order) => sum + order.totalAmount, 0);
  const defaultAddress = myAddresses.find((address) => address.isDefault) ?? myAddresses[0];

  return (
    <div className="container-page grid gap-8 py-10 lg:grid-cols-[260px_1fr]">
      <aside className="space-y-4">
        <div className="flex items-center gap-3">
          <Avatar className="size-14">
            <AvatarImage src={user.imageUrl} alt="" />
            <AvatarFallback className="bg-primary text-lg text-primary-foreground">
              {initials(user.givenName)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <p className="truncate font-heading text-lg font-semibold">{user.name}</p>
            <p className="truncate text-sm text-muted-foreground">{user.email}</p>
          </div>
        </div>
        <nav aria-label="Tài khoản" className="flex flex-col gap-1">
          {[
            { icon: User, label: "Thông tin cá nhân", href: "#profile" },
            { icon: Package, label: "Đơn hàng của tôi", href: "#orders" },
            { icon: MapPin, label: "Sổ địa chỉ", href: "#addresses" },
          ].map(({ icon: Icon, label, href }) => (
            <Button key={label} asChild variant="ghost" className="justify-start">
              <a href={href}>
                <Icon /> {label}
              </a>
            </Button>
          ))}
          <SignOutButton redirectUrl="/">
            <Button variant="ghost" className="justify-start text-destructive hover:text-destructive">
              <LogOut /> Đăng xuất
            </Button>
          </SignOutButton>
        </nav>
      </aside>

      <div className="space-y-8">
        <h1 className="text-3xl font-semibold sm:text-4xl">Tài khoản của tôi</h1>

        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { label: "Tổng đơn hàng", value: myOrders.length },
            { label: "Đã chi tiêu", value: formatVND(totalSpent) },
            { label: "Điểm thưởng", value: Math.floor(totalSpent / 10000).toLocaleString("vi-VN") },
          ].map((stat) => (
            <Card key={stat.label} className="gap-1 py-5">
              <CardContent>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
                <p className="mt-1 font-heading text-2xl font-semibold">{stat.value}</p>
              </CardContent>
            </Card>
          ))}
        </div>

        <Card id="profile" className="scroll-mt-32">
          <CardHeader className="flex-row items-center justify-between">
            <CardTitle className="font-heading text-xl">Thông tin cá nhân</CardTitle>
            <EditProfileButton />
          </CardHeader>
          <CardContent>
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              {[
                ["Họ và tên", user.name],
                ["Email", user.email],
                ["Số điện thoại", user.phone ?? "Chưa cập nhật"],
                [
                  "Địa chỉ mặc định",
                  defaultAddress
                    ? `${defaultAddress.street}, ${defaultAddress.ward}, ${defaultAddress.district}, ${defaultAddress.city}`
                    : "Chưa cập nhật",
                ],
              ].map(([term, value]) => (
                <div key={term}>
                  <dt className="text-muted-foreground">{term}</dt>
                  <dd className="mt-0.5 font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>

        <Card id="orders" className="scroll-mt-32">
          <CardHeader>
            <CardTitle className="font-heading text-xl">Đơn hàng gần đây</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã đơn</TableHead>
                  <TableHead>Ngày đặt</TableHead>
                  <TableHead className="hidden md:table-cell">Sản phẩm</TableHead>
                  <TableHead>Trạng thái</TableHead>
                  <TableHead className="hidden sm:table-cell">Thanh toán</TableHead>
                  <TableHead className="text-right">Tổng tiền</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {myOrders.length > 0 ? (
                  myOrders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="font-medium">
                        <Link href={`/account/orders/${order.id}`} className="underline-offset-4 hover:underline">
                          #{order.id}
                        </Link>
                      </TableCell>
                      <TableCell>{formatDate(order.createdAt)}</TableCell>
                      <TableCell className="hidden max-w-60 truncate md:table-cell">
                        {order.firstBookTitle}
                        {order.totalItems > 1 ? ` và ${order.totalItems - 1} sản phẩm khác` : ""}
                      </TableCell>
                      <TableCell>
                        <OrderStatusBadge status={toOrderStatus(order.status)} />
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        <span className="text-muted-foreground">{paymentMethodShortLabel[order.paymentMethod]}</span>
                        {awaitsOnlinePayment(order) ? (
                          <>
                            <span className="text-muted-foreground"> · </span>
                            <span className="text-amber-700">chưa thanh toán</span>
                            <PayNowLink orderId={order.id} />
                          </>
                        ) : order.paymentStatus !== "Pending" ? (
                          <>
                            <span className="text-muted-foreground"> · </span>
                            <span className={order.paymentStatus === "Paid" ? "text-emerald-700" : "text-muted-foreground"}>
                              {paymentStatusText(order).toLowerCase()}
                            </span>
                          </>
                        ) : null}
                      </TableCell>
                      <TableCell className="text-right font-medium">{formatVND(order.totalAmount)}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-muted-foreground">
                      Bạn chưa có đơn hàng nào.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card id="addresses" className="scroll-mt-32">
          <CardHeader>
            <CardTitle className="font-heading text-xl">Sổ địa chỉ</CardTitle>
          </CardHeader>
          <CardContent>
            {myAddresses.length > 0 ? (
              <div className="grid gap-3 md:grid-cols-2">
                {myAddresses.map((address) => (
                  <div key={address.id} className="rounded-lg border p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="font-medium">
                          {address.recipientName}
                          {address.isDefault ? (
                            <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
                              Mặc định
                            </span>
                          ) : null}
                        </p>
                        <p className="mt-1 text-sm text-muted-foreground">{address.recipientPhone}</p>
                      </div>
                      <MapPin className="size-4 text-muted-foreground" />
                    </div>
                    <p className="mt-3 text-sm">
                      {address.street}, {address.ward}, {address.district}, {address.city}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                Bạn chưa có địa chỉ giao hàng.
              </p>
            )}
          </CardContent>
        </Card>

      </div>
    </div>
  );
}

function AccountSkeleton() {
  return (
    <div className="container-page grid gap-8 py-10 lg:grid-cols-[260px_1fr]" aria-busy>
      <div className="flex items-center gap-3">
        <Skeleton className="size-14 rounded-full" />
        <div className="space-y-2">
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-4 w-40" />
        </div>
      </div>
      <div className="space-y-8">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-4 sm:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-24" />
          ))}
        </div>
        <Skeleton className="h-48" />
      </div>
    </div>
  );
}
