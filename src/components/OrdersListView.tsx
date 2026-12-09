"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ClipboardList, RefreshCw } from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import OrderCard from "@/components/OrderCard";
import { isActiveOrder } from "@/lib/mock-orders";
import {
  mergeOrdersWithSnapshots,
  readClientOrderSnapshots,
} from "@/lib/client-orders";
import type { Order } from "@/types/order";

export default function OrdersListView({
  initialOrders,
}: {
  initialOrders: Order[];
}) {
  const { user, login } = useAuth();
  const currentUserId = user?.id ?? null;
  const [orders, setOrders] = useState<Order[]>(initialOrders);
  const [signingIn, setSigningIn] = useState(false);

  const refreshOrders = useCallback(async () => {
    try {
      const res = await fetch("/api/orders", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { orders?: Order[] };
      if (Array.isArray(data.orders)) {
        setOrders(
          mergeOrdersWithSnapshots(
            data.orders,
            readClientOrderSnapshots(),
            currentUserId,
          ),
        );
      }
    } catch {
      // Keep current list if network unavailable
    }
  }, [currentUserId]);

  useEffect(() => {
    let active = true;
    async function syncOrders() {
      try {
        const res = await fetch("/api/orders", { cache: "no-store" });
        if (!res.ok || !active) return;
        const data = (await res.json()) as { orders?: Order[] };
        if (active && Array.isArray(data.orders)) {
          setOrders(
            mergeOrdersWithSnapshots(
              data.orders,
              readClientOrderSnapshots(),
              currentUserId,
            ),
          );
        }
      } catch {
        // Keep current list if network unavailable
      }
    }
    void syncOrders();
    return () => {
      active = false;
    };
  }, [currentUserId]);

  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshOrders();
      }
    }, 5000);
    return () => clearInterval(timer);
  }, [refreshOrders]);

  async function handleDemoLogin() {
    setSigningIn(true);
    try {
      const res = await login("aarav@example.com", "Customer@123", "user");
      if (res.ok) {
        await refreshOrders();
      }
    } finally {
      setSigningIn(false);
    }
  }

  const activeOrders = orders.filter(isActiveOrder);
  const previousOrders = orders.filter((order) => !isActiveOrder(order));

  if (orders.length === 0) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <h1 className="text-3xl font-bold text-gray-900">My orders</h1>
        <div className="mt-8 flex flex-col items-center rounded-2xl border border-dashed border-orange-200 bg-white px-6 py-16 text-center">
          <ClipboardList
            size={44}
            className="text-orange-400"
            aria-hidden="true"
          />
          <h2 className="mt-4 text-lg font-semibold text-gray-900">
            No orders yet
          </h2>
          <p className="mt-1 max-w-sm text-sm text-gray-600">
            {user
              ? "When you place an order, you can track its live status here."
              : "Place an order from the menu or sign in to view your saved order history."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/menu"
              className="rounded-lg bg-orange-500 px-6 py-3 font-semibold text-white transition-colors hover:bg-orange-600"
            >
              Browse menu
            </Link>
            {!user && (
              <>
                <Link
                  href="/login?next=/orders"
                  className="rounded-lg border border-orange-200 bg-white px-5 py-3 font-semibold text-gray-700 transition-colors hover:bg-orange-50"
                >
                  Sign in
                </Link>
                <button
                  type="button"
                  disabled={signingIn}
                  onClick={() => void handleDemoLogin()}
                  className="rounded-lg border border-orange-200 bg-orange-50 px-5 py-3 font-semibold text-orange-700 transition-colors hover:bg-orange-100 disabled:opacity-60"
                >
                  {signingIn
                    ? "Signing in..."
                    : "Demo Customer (Aarav)"}
                </button>
              </>
            )}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-3xl font-bold text-gray-900">My orders</h1>
        <button
          type="button"
          onClick={() => void refreshOrders()}
          className="inline-flex items-center gap-1.5 rounded-lg border border-orange-200 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 transition-colors hover:bg-orange-50"
        >
          <RefreshCw size={14} aria-hidden="true" />
          Live updates
        </button>
      </div>

      <section className="mt-8">
        <h2 className="text-xl font-semibold text-gray-900">
          Active orders ({activeOrders.length})
        </h2>
        {activeOrders.length > 0 ? (
          <div className="mt-4 space-y-4">
            {activeOrders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>
        ) : (
          <p className="mt-4 rounded-xl bg-white px-4 py-6 text-center text-sm text-gray-600 shadow-sm">
            No active orders right now.
          </p>
        )}
      </section>

      <section className="mt-10">
        <h2 className="text-xl font-semibold text-gray-900">
          Previous orders ({previousOrders.length})
        </h2>
        {previousOrders.length > 0 ? (
          <div className="mt-4 space-y-4">
            {previousOrders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>
        ) : (
          <p className="mt-4 rounded-xl bg-white px-4 py-6 text-center text-sm text-gray-600 shadow-sm">
            Your completed and cancelled orders will appear here.
          </p>
        )}
      </section>
    </main>
  );
}
