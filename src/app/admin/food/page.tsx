import type { Metadata } from "next";
import AdminFoodView from "@/components/AdminFoodView";

export const metadata: Metadata = {
  title: "Food | Smart Canteen Admin",
};

export default function AdminFoodPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-bold text-gray-900">Food</h1>
      <p className="mt-1 text-sm text-gray-600">
        Add dishes, upload photos, update prices and availability, or
        deactivate items. Changes sync immediately with the live menu.
      </p>

      <div className="mt-6">
        <AdminFoodView />
      </div>
    </main>
  );
}
