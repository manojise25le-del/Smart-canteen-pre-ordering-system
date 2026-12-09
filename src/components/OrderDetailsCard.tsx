import OrderPickupQr from "@/components/OrderPickupQr";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/StatusBadge";
import { formatPrice } from "@/lib/format";
import { getFoodById } from "@/lib/mock-data";
import { getOrderTotal } from "@/lib/mock-orders";
import {
  formatDateValue,
  formatPlacedAt,
  formatTimeValue,
} from "@/lib/order-format";
import { PAYMENT_METHOD_LABELS } from "@/types/order";
import type { Order, PaymentStatus } from "@/types/order";

const paymentNotices: Partial<
  Record<PaymentStatus, { text: string; className: string }>
> = {
  PENDING: {
    text: "Payment is pending. Your order will be confirmed once the payment succeeds.",
    className: "bg-amber-50 text-amber-800",
  },
  PROCESSING: {
    text: "Your payment is being processed. Please do not pay again.",
    className: "bg-blue-50 text-blue-800",
  },
  FAILED: {
    text: "Payment failed. Your order will not be prepared until a payment succeeds.",
    className: "bg-red-50 text-red-800",
  },
  REFUNDED: {
    text: "This payment has been refunded.",
    className: "bg-purple-50 text-purple-800",
  },
};

export default function OrderDetailsCard({ order }: { order: Order }) {
  const showPickupPass =
    order.orderStatus !== "CANCELLED" && order.orderStatus !== "NO_SHOW";

  const notice =
    order.paymentMethod === "COUNTER" && order.paymentStatus === "PENDING"
      ? {
          text: "Pay at the counter when you collect your order. Uncollected counter orders incur a penalty equal to the order value before placing your next order.",
          className: "bg-amber-50 text-amber-800",
        }
      : paymentNotices[order.paymentStatus];

  return (
    <section className="rounded-2xl border border-orange-100 bg-white p-6 shadow-sm">
      {showPickupPass && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-orange-200 bg-gradient-to-r from-orange-50 to-amber-50 p-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-orange-700">
              Counter Pickup Pass
            </p>
            <p className="mt-0.5 text-2xl font-bold text-gray-900">
              #{order.orderNumber}
            </p>
            <p className="mt-0.5 text-xs text-gray-600">
              Show this pass at the counter · {formatDateValue(order.pickupDate)} at{" "}
              {formatTimeValue(order.pickupTime)}
            </p>
          </div>
          <OrderPickupQr
            orderId={order.id}
            orderNumber={order.orderNumber}
            passToken={order.passToken}
          />
        </div>
      )}

      <h2 className="text-lg font-semibold text-gray-900">Order details</h2>

      <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-gray-500">Order ID</dt>
          <dd className="mt-0.5 font-semibold text-gray-900">
            #{order.orderNumber}
          </dd>
        </div>
        <div>
          <dt className="text-gray-500">Placed</dt>
          <dd className="mt-0.5 font-medium text-gray-900">
            {formatPlacedAt(order.placedAt)}
          </dd>
        </div>
        {order.customerName && (
          <div>
            <dt className="text-gray-500">Customer</dt>
            <dd className="mt-0.5 font-medium text-gray-900">
              {order.customerName}
              {order.customerEmployeeId ? ` (${order.customerEmployeeId})` : ""}
            </dd>
          </div>
        )}
        <div>
          <dt className="text-gray-500">Pickup</dt>
          <dd className="mt-0.5 font-medium text-gray-900">
            {formatDateValue(order.pickupDate)} at{" "}
            {formatTimeValue(order.pickupTime)}
          </dd>
        </div>
        <div>
          <dt className="text-gray-500">Payment method</dt>
          <dd className="mt-0.5 font-medium text-gray-900">
            {PAYMENT_METHOD_LABELS[order.paymentMethod]}
            {order.paymentReferenceId ? ` (${order.paymentReferenceId})` : ""}
          </dd>
        </div>
        <div>
          <dt className="text-gray-500">Order status</dt>
          <dd className="mt-1">
            <OrderStatusBadge status={order.orderStatus} />
          </dd>
        </div>
        <div>
          <dt className="text-gray-500">Payment status</dt>
          <dd className="mt-1">
            <PaymentStatusBadge status={order.paymentStatus} />
          </dd>
        </div>
      </dl>

      {notice && (
        <p
          role="status"
          className={`mt-4 rounded-lg px-4 py-3 text-sm ${notice.className}`}
        >
          {notice.text}
        </p>
      )}

      <ul className="mt-6 divide-y divide-orange-100 border-t border-orange-100">
        {order.items.map((item) => {
          const fallbackFood = getFoodById(item.foodId);
          const photo = item.imageUrl ?? fallbackFood?.imagePreview;
          return (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 py-3 text-sm"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="flex h-14 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-orange-100 text-2xl">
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
                <div className="min-w-0">
                  <p className="truncate font-semibold text-gray-900">
                    {item.name}
                  </p>
                  <p className="text-gray-500">
                    {formatPrice(item.unitPrice)} × {item.quantity}
                  </p>
                </div>
              </div>
              <p className="shrink-0 font-semibold text-gray-900">
                {formatPrice(item.unitPrice * item.quantity)}
              </p>
            </li>
          );
        })}
      </ul>

      <div className="flex justify-between border-t border-orange-100 pt-4 text-base">
        <span className="font-bold text-gray-900">Total</span>
        <span className="font-bold text-gray-900">
          {formatPrice(getOrderTotal(order))}
        </span>
      </div>
      <p className="mt-2 text-xs text-gray-500">
        Prices shown are locked at the time this order was placed.
      </p>

      {order.notes.trim() !== "" && (
        <p className="mt-4 text-sm text-gray-600">
          <span className="font-medium text-gray-900">Your notes: </span>
          {order.notes}
        </p>
      )}
    </section>
  );
}
