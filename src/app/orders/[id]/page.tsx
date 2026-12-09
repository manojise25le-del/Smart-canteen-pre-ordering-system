import type { Metadata } from "next";
import { notFound } from "next/navigation";
import OrderTrackingView from "@/components/OrderTrackingView";
import { verifyOrderPassToken } from "@/lib/server/order-token";
import { ensureOrderPersisted, getOrderById } from "@/lib/server/store";

export const dynamic = "force-dynamic";

type OrderPageProps = {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ p?: string }>;
};

export async function generateMetadata({
  params,
  searchParams,
}: OrderPageProps): Promise<Metadata> {
  const { id } = await params;
  const { p } = await searchParams;
  const order = (await getOrderById(id)) ?? verifyOrderPassToken(p, id);

  return {
    title: order
      ? `Order #${order.orderNumber} | Smart Canteen`
      : "Order not found | Smart Canteen",
  };
}

export default async function OrderTrackingPage({
  params,
  searchParams,
}: OrderPageProps) {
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

  return <OrderTrackingView initialOrder={order} />;
}
