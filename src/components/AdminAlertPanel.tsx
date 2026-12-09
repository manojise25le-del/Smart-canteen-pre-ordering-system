"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Bell, X } from "lucide-react";
import { useAdminOrders } from "@/components/AdminOrdersProvider";
import { formatPrice } from "@/lib/format";
import { PAYMENT_METHOD_LABELS } from "@/types/order";

export default function AdminAlertPanel() {
  const pathname = usePathname();
  const { newOrderAlert, dismissAlert } = useAdminOrders();

  if (pathname === "/admin/login" || !newOrderAlert) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50 w-72 max-w-[calc(100vw-2rem)]">
      <div
        role="status"
        className="rounded-xl border border-orange-300 bg-orange-50 p-4 shadow-lg"
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-start gap-2">
            <Bell
              size={18}
              className="mt-0.5 shrink-0 text-orange-600"
              aria-hidden="true"
            />
            <div>
              <p className="font-semibold text-orange-900">
                New order #{newOrderAlert.orderNumber}
              </p>
              <p className="text-sm text-orange-800">
                {formatPrice(newOrderAlert.total)} |{" "}
                {PAYMENT_METHOD_LABELS[newOrderAlert.paymentMethod]}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={dismissAlert}
            aria-label="Dismiss new order alert"
            className="rounded-md p-1 text-orange-700 hover:bg-orange-100"
          >
            <X size={16} aria-hidden="true" />
          </button>
        </div>
        <Link
          href="/admin/orders"
          onClick={dismissAlert}
          className="mt-2 inline-block text-sm font-semibold text-orange-700 underline hover:text-orange-900"
        >
          View orders
        </Link>
      </div>
    </div>
  );
}
