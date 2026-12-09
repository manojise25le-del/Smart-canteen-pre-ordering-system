import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Check, Clock, Info, Receipt, X } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import BillReceipt from "@/components/BillReceipt";
import OrderDetailsCard from "@/components/OrderDetailsCard";
import { verifyOrderPassToken } from "@/lib/server/order-token";
import { ensureOrderPersisted, getOrderById } from "@/lib/server/store";
import type { Order } from "@/types/order";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Order confirmation | Arsh Foods",
};

type ConfirmationProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ p?: string }>;
};

interface Banner {
  title: string;
  text: string;
  Icon: LucideIcon;
  circleClass: string;
}

function getBanner(order: Order): Banner {
  if (order.paymentMethod === "COUNTER" && order.paymentStatus === "PENDING") {
    return {
      title: "Order confirmed",
      text: "Please pay at the counter when you collect your order.",
      Icon: Check,
      circleClass: "bg-green-100 text-green-700",
    };
  }

  switch (order.paymentStatus) {
    case "SUCCESS":
      return {
        title: "Payment successful",
        text: "Your order has been confirmed.",
        Icon: Check,
        circleClass: "bg-green-100 text-green-700",
      };
    case "PENDING":
    case "PROCESSING":
      return {
        title: "Payment pending",
        text: "We are still waiting for the payment result. Please do not pay again.",
        Icon: Clock,
        circleClass: "bg-amber-100 text-amber-700",
      };
    case "FAILED":
      return {
        title: "Payment failed",
        text: "Your order has not been confirmed. You can place a new order from the menu.",
        Icon: X,
        circleClass: "bg-red-100 text-red-700",
      };
    case "REFUNDED":
      return {
        title: "Payment refunded",
        text: "This order was cancelled and your payment has been refunded.",
        Icon: Info,
        circleClass: "bg-purple-100 text-purple-700",
      };
  }
}

export default async function OrderConfirmationPage({
  params,
  searchParams,
}: ConfirmationProps) {
  const { id } = await params;
  const { p } = await searchParams;

  let order = await getOrderById(id);
  if (!order && p) {
    const verified = verifyOrderPassToken(p, id);
    if (verified) {
      order = await ensureOrderPersisted(verified);
    }
  }

  if (!order) {
    notFound();
  }

  const banner = getBanner(order);
  const BannerIcon = banner.Icon;
  const trackHref = order.passToken
    ? `/orders/${order.id}?p=${encodeURIComponent(order.passToken)}`
    : `/orders/${order.id}`;
  const billHref = order.passToken
    ? `/bill/${order.id}?p=${encodeURIComponent(order.passToken)}`
    : `/bill/${order.id}`;
  const showGeneratedBill =
    order.paymentStatus === "SUCCESS" || order.paymentMethod === "COUNTER";

  return (
    <main className="mx-auto max-w-2xl px-4 py-10 sm:px-6 print:max-w-none print:px-0 print:py-0">
      <div className="flex flex-col items-center text-center print:hidden">
        <span
          className={`flex h-16 w-16 items-center justify-center rounded-full ${banner.circleClass}`}
        >
          <BannerIcon size={32} aria-hidden="true" />
        </span>
        <h1 className="mt-4 text-3xl font-bold text-gray-900">
          {banner.title}
        </h1>
        <p className="mt-2 text-gray-600">{banner.text}</p>
        {(order.paymentStatus === "SUCCESS" ||
          order.paymentMethod === "COUNTER") && (
          <p className="mt-2 text-sm text-gray-500">
            Show order number{" "}
            <span className="font-semibold text-gray-900">
              #{order.orderNumber}
            </span>{" "}
            at the counter when you collect.
          </p>
        )}
      </div>

      <div className="mt-8 print:mt-0">
        {showGeneratedBill ? (
          <BillReceipt order={order} />
        ) : (
          <OrderDetailsCard order={order} />
        )}
      </div>

      <div className="mt-6 flex flex-wrap justify-center gap-3 print:hidden">
        <Link
          href={trackHref}
          className="rounded-lg bg-orange-500 px-6 py-3 font-semibold text-white transition-colors hover:bg-orange-600"
        >
          Track order
        </Link>
        <Link
          href={billHref}
          className="inline-flex items-center gap-1.5 rounded-lg border border-orange-200 bg-white px-5 py-3 font-semibold text-gray-700 transition-colors hover:bg-orange-50"
        >
          <Receipt size={16} aria-hidden="true" />
          Open printable bill
        </Link>
        <Link
          href="/menu"
          className="rounded-lg border border-orange-200 bg-white px-6 py-3 font-semibold text-gray-700 transition-colors hover:bg-orange-50"
        >
          Order more
        </Link>
      </div>
    </main>
  );
}
