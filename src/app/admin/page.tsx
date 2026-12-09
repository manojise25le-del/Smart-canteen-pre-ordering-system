"use client";

import Link from "next/link";
import {
  Ban,
  Banknote,
  Check,
  ChefHat,
  ClipboardList,
  Clock,
  PackageCheck,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { useAdminCatalog } from "@/components/AdminCatalogProvider";
import { useAdminOrders } from "@/components/AdminOrdersProvider";
import StatCard from "@/components/StatCard";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/StatusBadge";
import { getDashboardStats } from "@/lib/admin-stats";
import { formatPrice } from "@/lib/format";
import { getFoodById } from "@/lib/mock-data";
import { getOrderTotal } from "@/lib/mock-orders";
import { formatDateValue, formatTimeValue } from "@/lib/order-format";
import { PAYMENT_METHOD_LABELS } from "@/types/order";

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

export default function AdminDashboardPage() {
  const { orders, penalties } = useAdminOrders();
  const { foods } = useAdminCatalog();
  const stats = getDashboardStats(orders, penalties, foods);

  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
      <p className="mt-1 text-sm text-gray-600">
        Live Arsh Foods kitchen operations for {formatDateValue(stats.today)}.
        Revenue counts paid orders only.
      </p>

      <section
        aria-label="Today at a glance"
        className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4"
      >
        <StatCard
          label="Today's orders"
          value={String(stats.ordersToday)}
          Icon={ClipboardList}
        />
        <StatCard
          label="Today's revenue"
          value={formatPrice(stats.revenueToday)}
          hint="Paid orders only"
          Icon={Wallet}
        />
        <StatCard
          label="Pending orders"
          value={String(stats.pendingToday)}
          hint="Placed or confirmed, not started"
          Icon={Clock}
        />
        <StatCard
          label="Preparing"
          value={String(stats.preparingToday)}
          Icon={ChefHat}
        />
        <StatCard
          label="Ready for pickup"
          value={String(stats.readyToday)}
          Icon={PackageCheck}
        />
        <StatCard
          label="Completed"
          value={String(stats.completedToday)}
          Icon={Check}
        />
        <StatCard
          label="Food items"
          value={String(stats.foodCount)}
          hint={`${stats.soldOutCount} sold out`}
          Icon={UtensilsCrossed}
          href="/admin/food"
        />
      </section>

      <h2 className="mt-10 text-xl font-semibold text-gray-900">
        Needs attention
      </h2>
      <section
        aria-label="Needs attention"
        className="mt-4 grid gap-4 sm:grid-cols-2"
      >
        <StatCard
          label="Counter payments to collect"
          value={formatPrice(stats.counterToCollectAmount)}
          hint={`${plural(stats.counterToCollectCount, "order", "orders")} confirmed, not yet paid`}
          Icon={Banknote}
          href="/admin/payments"
        />
        <StatCard
          label="Unpaid penalties"
          value={formatPrice(stats.unpaidPenaltyAmount)}
          hint={plural(stats.unpaidPenaltyCount, "penalty", "penalties")}
          Icon={Ban}
          href="/admin/penalties"
        />
      </section>

      <div className="mt-10 flex items-end justify-between gap-4">
        <h2 className="text-xl font-semibold text-gray-900">Recent orders</h2>
        <Link
          href="/admin/orders"
          className="text-sm font-semibold text-orange-600 hover:text-orange-700"
        >
          View all orders
        </Link>
      </div>

      <div className="mt-4 overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-sm">
        <table className="w-full min-w-[44rem] text-left text-sm">
          <caption className="sr-only">Recent orders</caption>
          <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
            <tr>
              <th scope="col" className="px-4 py-3 font-medium">Order</th>
              <th scope="col" className="px-4 py-3 font-medium">Customer</th>
              <th scope="col" className="px-4 py-3 font-medium">Items</th>
              <th scope="col" className="px-4 py-3 font-medium">Total</th>
              <th scope="col" className="px-4 py-3 font-medium">Pickup</th>
              <th scope="col" className="px-4 py-3 font-medium">Payment</th>
              <th scope="col" className="px-4 py-3 font-medium">Order status</th>
              <th scope="col" className="px-4 py-3 font-medium">Payment status</th>
            </tr>
          </thead>
          <tbody>
            {stats.recentOrders.map((order) => (
              <tr key={order.id} className="border-b border-gray-100 last:border-0">
                <td className="px-4 py-3 font-semibold text-gray-900">
                  #{order.orderNumber}
                </td>
                <td className="px-4 py-3 text-gray-700">
                  {order.customerName ?? "Customer"}
                </td>
                <td className="max-w-[16rem] px-4 py-3 text-gray-700">
                  <div className="flex items-center gap-2.5">
                    <div className="flex -space-x-2">
                      {order.items.slice(0, 3).map((item) => {
                        const photo =
                          item.imageUrl ?? getFoodById(item.foodId)?.imagePreview;
                        return photo ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            key={item.id}
                            src={photo}
                            alt={item.name}
                            className="h-8 w-8 rounded-lg border border-white object-cover shadow-xs"
                          />
                        ) : null;
                      })}
                    </div>
                    <span className="truncate">
                      {order.items
                        .map((item) => `${item.name} × ${item.quantity}`)
                        .join(", ")}
                    </span>
                  </div>
                </td>
                <td className="px-4 py-3 font-medium text-gray-900">
                  {formatPrice(getOrderTotal(order))}
                </td>
                <td className="px-4 py-3 text-gray-700">
                  {formatDateValue(order.pickupDate)},{" "}
                  {formatTimeValue(order.pickupTime)}
                </td>
                <td className="px-4 py-3 text-gray-700">
                  {PAYMENT_METHOD_LABELS[order.paymentMethod]}
                </td>
                <td className="px-4 py-3">
                  <OrderStatusBadge status={order.orderStatus} />
                </td>
                <td className="px-4 py-3">
                  <PaymentStatusBadge status={order.paymentStatus} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
