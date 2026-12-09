import Link from "next/link";
import { ArrowRight, Receipt } from "lucide-react";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/StatusBadge";
import { formatPrice } from "@/lib/format";
import { getFoodById } from "@/lib/mock-data";
import { getOrderTotal, isActiveOrder } from "@/lib/mock-orders";
import {
  formatDateValue,
  formatPlacedAt,
  formatTimeValue,
} from "@/lib/order-format";
import type { Order } from "@/types/order";

export default function OrderCard({ order }: { order: Order }) {
  const isActive = isActiveOrder(order);

  return (
    <article className="rounded-2xl border border-orange-100 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-gray-900">
            Order #{order.orderNumber}
          </h3>
          <p className="text-sm text-gray-500">
            Placed {formatPlacedAt(order.placedAt)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <OrderStatusBadge status={order.orderStatus} />
          <PaymentStatusBadge status={order.paymentStatus} />
        </div>
      </div>

      {/* Restaurant food image strip for items in this order */}
      <ul className="mt-4 grid gap-2.5 sm:grid-cols-2">
        {order.items.map((item) => {
          const fallbackFood = getFoodById(item.foodId);
          const photo = item.imageUrl ?? fallbackFood?.imagePreview;
          return (
            <li
              key={item.id}
              className="flex items-center gap-3 rounded-xl border border-orange-100/80 bg-orange-50/40 p-2"
            >
              <div className="flex h-12 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-orange-100 text-xl">
                {photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photo}
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  fallbackFood?.emoji ?? "🍽️"
                )}
              </div>
              <div className="min-w-0 flex-1 text-sm">
                <p className="truncate font-semibold text-gray-900">
                  {item.name}
                </p>
                <p className="text-xs text-gray-600">
                  Qty {item.quantity} · {formatPrice(item.unitPrice * item.quantity)}
                </p>
              </div>
            </li>
          );
        })}
      </ul>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-orange-100 pt-4 text-sm">
        <p className="text-gray-600">
          Pickup:{" "}
          <span className="font-medium text-gray-900">
            {formatDateValue(order.pickupDate)},{" "}
            {formatTimeValue(order.pickupTime)}
          </span>
          <span className="mx-2 text-gray-300" aria-hidden="true">
            |
          </span>
          Total:{" "}
          <span className="font-semibold text-gray-900">
            {formatPrice(getOrderTotal(order))}
          </span>
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <Link
            href={
              order.passToken
                ? `/bill/${order.id}?p=${encodeURIComponent(order.passToken)}`
                : `/bill/${order.id}`
            }
            aria-label={`View bill for order ${order.orderNumber}`}
            className="inline-flex items-center gap-1 font-medium text-gray-600 hover:text-orange-600"
          >
            <Receipt size={15} aria-hidden="true" />
            Bill
          </Link>

          <Link
            href={
              order.passToken
                ? `/orders/${order.id}?p=${encodeURIComponent(order.passToken)}`
                : `/orders/${order.id}`
            }
            aria-label={`${isActive ? "Track" : "View details of"} order ${order.orderNumber}`}
            className="inline-flex items-center gap-1 font-semibold text-orange-600 hover:text-orange-700"
          >
            {isActive ? "Track order" : "View details"}
            <ArrowRight size={16} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}
