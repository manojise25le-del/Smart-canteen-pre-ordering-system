import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, UtensilsCrossed } from "lucide-react";
import BillReceipt from "@/components/BillReceipt";
import { verifyOrderPassToken } from "@/lib/server/order-token";
import { ensureOrderPersisted, getOrderById } from "@/lib/server/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Customer Bill | Arsh Foods",
};

type BillPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ p?: string }>;
};

export default async function BillPage({
  params,
  searchParams,
}: BillPageProps) {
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

  const trackHref = order.passToken
    ? `/orders/${order.id}?p=${encodeURIComponent(order.passToken)}`
    : `/orders/${order.id}`;

  return (
    <main className="mx-auto max-w-2xl px-4 py-8 sm:px-6 print:max-w-none print:px-0 print:py-0">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href={trackHref}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-600 hover:text-orange-600"
        >
          <ArrowLeft size={16} aria-hidden="true" />
          Back to order #{order.orderNumber}
        </Link>
        <Link
          href="/menu"
          className="inline-flex items-center gap-1.5 text-sm font-semibold text-orange-600 hover:text-orange-700"
        >
          <UtensilsCrossed size={15} aria-hidden="true" />
          Order more
        </Link>
      </div>

      <BillReceipt order={order} />
    </main>
  );
}
