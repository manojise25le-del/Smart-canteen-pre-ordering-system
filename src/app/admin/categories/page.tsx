import type { Metadata } from "next";
import AdminCategoriesView from "@/components/AdminCategoriesView";

export const metadata: Metadata = {
  title: "Categories | Smart Canteen Admin",
};

export default function AdminCategoriesPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
      <h1 className="text-3xl font-bold text-gray-900">Categories</h1>
      <p className="mt-1 text-sm text-gray-600">
        Organize your food menu. Categories are deactivated instead of deleted
        so past orders remain intact.
      </p>

      <div className="mt-6">
        <AdminCategoriesView />
      </div>
    </main>
  );
}
