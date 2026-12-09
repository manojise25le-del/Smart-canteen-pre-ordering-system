"use client";

import { useState } from "react";
import Link from "next/link";
import { Receipt } from "lucide-react";
import { useAdminOrders } from "@/components/AdminOrdersProvider";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/StatusBadge";
import { formatPrice } from "@/lib/format";
import { getFoodById } from "@/lib/mock-data";
import { getOrderTotal } from "@/lib/mock-orders";
import {
  formatDateValue,
  formatPlacedAt,
  formatTimeValue,
} from "@/lib/order-format";
import { getBlockReason, getNextStatuses } from "@/lib/order-transitions";
import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
} from "@/types/order";
import type { Order, OrderStatus } from "@/types/order";

type Filter = "ALL" | OrderStatus;
const filters: Filter[] = ["ALL", ...ORDER_STATUSES];

const actionLabels: Record<OrderStatus, string> = {
  PLACED: "Mark placed",
  CONFIRMED: "Confirm order",
  PREPARING: "Start preparing",
  READY: "Mark ready",
  COMPLETED: "Mark collected",
  CANCELLED: "Cancel order",
  NO_SHOW: "Mark no-show",
};

const primaryButton =
  "rounded-lg bg-orange-500 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-400 disabled:hover:bg-gray-200";
const dangerButton =
  "rounded-lg border border-red-300 bg-white px-3 py-2 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:cursor-not-allowed disabled:border-gray-200 disabled:text-gray-400 disabled:hover:bg-white";

export default function AdminOrdersView() {
  const { orders } = useAdminOrders();
  const [filter, setFilter] = useState<Filter>("ALL");

  const visibleOrders =
    filter === "ALL"
      ? orders
      : orders.filter((order) => order.orderStatus === filter);

  function countFor(value: Filter): number {
    return value === "ALL"
      ? orders.length
      : orders.filter((order) => order.orderStatus === value).length;
  }

  return (
    <div>
      <div
        className="flex gap-2 overflow-x-auto pb-1"
        role="group"
        aria-label="Filter by order status"
      >
        {filters.map((value) => {
          const isSelected = value === filter;
          return (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              aria-pressed={isSelected}
              className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                isSelected
                  ? "border-orange-500 bg-orange-500 text-white"
                  : "border-gray-300 bg-white text-gray-700 hover:bg-gray-100"
              }`}
            >
              {value === "ALL" ? "All" : ORDER_STATUS_LABELS[value]} (
              {countFor(value)})
            </button>
          );
        })}
      </div>

      {visibleOrders.length > 0 ? (
        <ul className="mt-6 space-y-4">
          {visibleOrders.map((order) => (
            <AdminOrderCard key={order.id} order={order} />
          ))}
        </ul>
      ) : (
        <p className="mt-6 rounded-xl border border-dashed border-gray-300 bg-white px-4 py-10 text-center text-sm text-gray-600">
          No orders with this status.
        </p>
      )}
    </div>
  );
}

function AdminOrderCard({ order }: { order: Order }) {
  const { changeStatus, markCounterPaid, verifyUpiPaid } = useAdminOrders();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const nextStatuses = getNextStatuses(order);
  const blockedReasons = nextStatuses.flatMap((next) => {
    const reason = getBlockReason(order, next);
    return reason ? [{ next, reason }] : [];
  });

  const canMarkPaid =
    order.paymentMethod === "COUNTER" &&
    order.paymentStatus === "PENDING" &&
    order.orderStatus !== "CANCELLED" &&
    order.orderStatus !== "NO_SHOW";

  const canVerifyUpi =
    order.paymentMethod === "UPI" &&
    (order.paymentStatus === "PROCESSING" || order.paymentStatus === "PENDING") &&
    order.orderStatus !== "CANCELLED" &&
    order.orderStatus !== "NO_SHOW";

  const billHref = order.passToken
    ? `/bill/${order.id}?p=${encodeURIComponent(order.passToken)}`
    : `/bill/${order.id}`;

  async function handleStatus(next: OrderStatus) {
    if (next === "CANCELLED") {
      const refundNote =
        order.paymentStatus === "SUCCESS"
          ? " The customer's payment will be marked refunded."
          : "";
      if (
        !window.confirm(`Cancel order #${order.orderNumber}?${refundNote}`)
      ) {
        return;
      }
    }

    if (next === "NO_SHOW") {
      const createsPenalty =
        order.paymentMethod === "COUNTER" && order.paymentStatus === "PENDING";
      const penaltyText = createsPenalty
        ? ` A penalty of ${formatPrice(getOrderTotal(order))} will be created, and the customer must pay it before placing another order.`
        : " No penalty applies because this order is already paid.";

      if (
        !window.confirm(
          `Mark order #${order.orderNumber} as a no-show? It was not collected.${penaltyText}`,
        )
      ) {
        return;
      }
    }

    setBusy(true);
    setError(null);
    try {
      const problem = await changeStatus(order.id, next);
      if (problem) setError(problem);
    } finally {
      setBusy(false);
    }
  }

  async function handleMarkPaid() {
    setBusy(true);
    setError(null);
    try {
      const problem = await markCounterPaid(order.id);
      if (problem) setError(problem);
    } finally {
      setBusy(false);
    }
  }

  async function handleVerifyUpi() {
    setBusy(true);
    setError(null);
    try {
      const problem = await verifyUpiPaid(order.id);
      if (problem) setError(problem);
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-gray-900">
            Order #{order.orderNumber}
            {order.customerName ? ` — ${order.customerName}` : ""}
          </h2>
          <p className="text-sm text-gray-500">
            Placed {formatPlacedAt(order.placedAt)}
            {order.customerEmployeeId ? ` • ${order.customerEmployeeId}` : ""}
            {order.customerPhone ? ` • ${order.customerPhone}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <OrderStatusBadge status={order.orderStatus} />
          <PaymentStatusBadge status={order.paymentStatus} />
        </div>
      </div>

      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {order.items.map((item) => {
          const fallback = getFoodById(item.foodId);
          const photo = item.imageUrl ?? fallback?.imagePreview;
          return (
            <li
              key={item.id}
              className="flex items-center gap-2.5 rounded-xl border border-gray-100 bg-gray-50 p-2 text-sm text-gray-800"
            >
              <div className="flex h-10 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-orange-100 text-lg">
                {photo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={photo}
                    alt={item.name}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  fallback?.emoji ?? "🍽️"
                )}
              </div>
              <span className="font-medium">
                {item.name} × {item.quantity}
              </span>
            </li>
          );
        })}
      </ul>

      {order.notes.trim() !== "" && (
        <p className="mt-2 text-sm text-gray-600">
          <span className="font-medium text-gray-900">Notes: </span>
          {order.notes}
        </p>
      )}

      <p className="mt-3 text-sm text-gray-600">
        Pickup:{" "}
        <span className="font-medium text-gray-900">
          {formatDateValue(order.pickupDate)},{" "}
          {formatTimeValue(order.pickupTime)}
        </span>
        <span className="mx-2 text-gray-300" aria-hidden="true">
          |
        </span>
        {PAYMENT_METHOD_LABELS[order.paymentMethod]}
        <span className="mx-2 text-gray-300" aria-hidden="true">
          |
        </span>
        Total:{" "}
        <span className="font-semibold text-gray-900">
          {formatPrice(getOrderTotal(order))}
        </span>
        {order.paymentReferenceId && (
          <>
            <span className="mx-2 text-gray-300" aria-hidden="true">
              |
            </span>
            Ref:{" "}
            <span className="font-mono text-xs text-gray-700">
              {order.paymentReferenceId}
            </span>
          </>
        )}
      </p>

      {canMarkPaid && (
        <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Not paid. Collect {formatPrice(getOrderTotal(order))} at the counter,
          then mark it paid.
        </p>
      )}

      {canVerifyUpi && (
        <p className="mt-3 rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-800">
          UPI transfer awaiting confirmation. Verify receipt for{" "}
          {formatPrice(getOrderTotal(order))} to mark paid &amp; issue bill.
        </p>
      )}

      <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-100 pt-4">
        {canMarkPaid && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleMarkPaid()}
            className={primaryButton}
          >
            Mark paid at counter
          </button>
        )}

        {canVerifyUpi && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleVerifyUpi()}
            className={primaryButton}
          >
            Verify UPI payment
          </button>
        )}

        <Link
          href={billHref}
          className="inline-flex items-center gap-1.5 rounded-lg border border-orange-200 bg-orange-50/70 px-3 py-2 text-sm font-semibold text-orange-700 transition-colors hover:bg-orange-100"
        >
          <Receipt size={15} aria-hidden="true" />
          Bill
        </Link>

        {nextStatuses.map((next) => {
          const isBlocked = getBlockReason(order, next) !== undefined;
          const isDanger = next === "CANCELLED" || next === "NO_SHOW";
          const label =
            next === "CANCELLED" && order.paymentStatus === "SUCCESS"
              ? "Cancel & refund"
              : actionLabels[next];
          return (
            <button
              key={next}
              type="button"
              disabled={isBlocked || busy}
              onClick={() => void handleStatus(next)}
              className={isDanger ? dangerButton : primaryButton}
            >
              {label}
            </button>
          );
        })}

        {nextStatuses.length === 0 && !canMarkPaid && (
          <p className="text-sm text-gray-500">No further actions.</p>
        )}
      </div>

      {blockedReasons.length > 0 && (
        <ul className="mt-3 space-y-1 text-xs text-gray-500">
          {blockedReasons.map(({ next, reason }) => (
            <li key={next}>
              <span className="font-medium">{actionLabels[next]}:</span>{" "}
              {reason}
            </li>
          ))}
        </ul>
      )}

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {error}
        </p>
      )}
    </li>
  );
}
