import type { Metadata } from "next";
import AdminPenaltiesView from "@/components/AdminPenaltiesView";

export const metadata: Metadata = {
  title: "Penalties | Smart Canteen Admin",
};

export default function AdminPenaltiesPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-bold text-gray-900">Penalties</h1>
      <p className="mt-1 text-sm text-gray-600">
        Manage no-show penalties, mark counter settlements as paid, or waive
        penalties when needed.
      </p>

      <div className="mt-6">
        <AdminPenaltiesView />
      </div>
    </main>
  );
}
