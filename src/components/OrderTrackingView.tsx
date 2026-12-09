"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Receipt, RefreshCw, XCircle } from "lucide-react";
import OrderDetailsCard from "@/components/OrderDetailsCard";
import OrderTracker from "@/components/OrderTracker";
import { formatPlacedAt } from "@/lib/order-format";
import { saveClientOrderSnapshot } from "@/lib/client-orders";
import type { Order } from "@/types/order";

export default function OrderTrackingView({
  initialOrder,
}: {
  initialOrder: Order;
}) {
  const [order, setOrder] = useState<Order>(initialOrder);
  const [cancelling, setCancelling] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);

  useEffect(() => {
    saveClientOrderSnapshot(order);
  }, [order]);

  const refreshOrder = useCallback(async () => {
    try {
      const suffix = order.passToken
        ? `?p=${encodeURIComponent(order.passToken)}`
        : "";
      const res = await fetch(`/api/orders/${order.id}${suffix}`, {
        cache: "no-store",
      });
      if (!res.ok) return;
      const data = (await res.json()) as { order?: Order };
      if (data.order) setOrder(data.order);
    } catch {
      // ignore offline polling hiccups
    }
  }, [order.id, order.passToken]);

  useEffect(() => {
    const isTerminal =
      order.orderStatus === "COMPLETED" ||
      order.orderStatus === "CANCELLED" ||
      order.orderStatus === "NO_SHOW";
    if (isTerminal) return;

    const pollMs =
      order.paymentStatus === "PROCESSING" || order.paymentStatus === "PENDING"
        ? 2500
        : 4000;

    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshOrder();
      }
    }, pollMs);
    return () => clearInterval(timer);
  }, [order.orderStatus, order.paymentStatus, refreshOrder]);

  const canCancel =
    order.orderStatus === "PLACED" || order.orderStatus === "CONFIRMED";

  async function handleCancel() {
    const refundNote =
      order.paymentStatus === "SUCCESS"
        ? " Your UPI payment will be marked refunded immediately."
        : "";
    if (
      !window.confirm(
        `Cancel order #${order.orderNumber}?${refundNote}`,
      )
    ) {
      return;
    }

    setCancelling(true);
    setCancelError(null);
    try {
      const res = await fetch(`/api/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "cancel",
          passToken: order.passToken,
        }),
      });
      const data = (await res.json()) as { order?: Order; error?: string };
      if (!res.ok || !data.order) {
        setCancelError(data.error ?? "Unable to cancel this order");
        return;
      }
      setOrder(data.order);
    } catch {
      setCancelError("Network error while cancelling order.");
    } finally {
      setCancelling(false);
    }
  }

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <Link
        href="/orders"
        className="inline-flex items-center gap-1 text-sm font-medium text-gray-600 hover:text-orange-600"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        Back to my orders
      </Link>

      <div className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Order #{order.orderNumber}
          </h1>
          <p className="mt-1 text-gray-600">
            Placed {formatPlacedAt(order.placedAt)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={
              order.passToken
                ? `/bill/${order.id}?p=${encodeURIComponent(order.passToken)}`
                : `/bill/${order.id}`
            }
            className="inline-flex items-center gap-1.5 rounded-lg border border-orange-200 bg-orange-50 px-3 py-2 text-xs font-semibold text-orange-700 transition-colors hover:bg-orange-100"
          >
            <Receipt size={14} aria-hidden="true" />
            View / Print Bill
          </Link>

          <button
            type="button"
            onClick={() => void refreshOrder()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-orange-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 transition-colors hover:bg-orange-50"
          >
            <RefreshCw size={14} aria-hidden="true" />
            Refresh status
          </button>

          {canCancel && (
            <button
              type="button"
              disabled={cancelling}
              onClick={() => void handleCancel()}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-300 bg-white px-3 py-2 text-xs font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-60"
            >
              <XCircle size={14} aria-hidden="true" />
              {cancelling ? "Cancelling..." : "Cancel order"}
            </button>
          )}
        </div>
      </div>

      {cancelError && (
        <p
          role="alert"
          className="mt-4 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700"
        >
          {cancelError}
        </p>
      )}

      <div className="mt-8 grid gap-8 lg:grid-cols-5">
        <section className="rounded-2xl border border-orange-100 bg-white p-6 shadow-sm lg:col-span-2">
          <h2 className="mb-6 text-lg font-semibold text-gray-900">
            Order progress
          </h2>
          <OrderTracker status={order.orderStatus} />
        </section>

        <div className="lg:col-span-3">
          <OrderDetailsCard order={order} />
        </div>
      </div>
    </main>
  );
}
