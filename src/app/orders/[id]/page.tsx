import type { Metadata } from "next";
import { notFound } from "next/navigation";
import OrderTrackingView from "@/components/OrderTrackingView";
import { getOrderById } from "@/lib/server/store";

export const dynamic = "force-dynamic";

type OrderPageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({
  params,
}: OrderPageProps): Promise<Metadata> {
  const { id } = await params;
  const order = await getOrderById(id);

  return {
    title: order
      ? `Order #${order.orderNumber} | Smart Canteen`
      : "Order not found | Smart Canteen",
  };
}

export default async function OrderTrackingPage({ params }: OrderPageProps) {
  const { id } = await params;
  const order = await getOrderById(id);

  if (!order) {
    notFound();
  }

  return <OrderTrackingView initialOrder={order} />;
}
