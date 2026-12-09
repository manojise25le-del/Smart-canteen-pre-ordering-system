import type { Metadata } from "next";
import AdminOrdersView from "@/components/AdminOrdersView";

export const metadata: Metadata = {
  title: "Orders | Smart Canteen Admin",
};

export default function AdminOrdersPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-bold text-gray-900">Orders</h1>
      <p className="mt-1 text-sm text-gray-600">
        Newest first. Track customer orders, verify counter payments, and
        advance preparation stages in real time.
      </p>

      <div className="mt-6">
        <AdminOrdersView />
      </div>
    </main>
  );
}
