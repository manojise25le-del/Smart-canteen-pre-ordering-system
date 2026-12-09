import type { Metadata } from "next";
import OrdersListView from "@/components/OrdersListView";
import { readGuestOrderIds, readSessionFromCookies } from "@/lib/server/auth";
import { getOrdersForViewer } from "@/lib/server/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "My Orders | Smart Canteen",
  description: "Track your active orders and see your past orders.",
};

export default async function OrdersPage() {
  const session = await readSessionFromCookies();
  const guestOrderIds = await readGuestOrderIds();
  const orders = await getOrdersForViewer(session?.uid ?? null, guestOrderIds);

  return <OrdersListView initialOrders={orders} />;
}
