import type { Metadata } from "next";
import MenuBrowser from "@/components/MenuBrowser";
import { getPublicMenu } from "@/lib/server/store";
import { normalizeTableCode } from "@/lib/table-qr";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Menu | Smart Canteen",
  description: "Browse today's freshly prepared menu and pre-order your meal.",
};

export default async function MenuPage({
  searchParams,
}: {
  searchParams: Promise<{ table?: string; category?: string; source?: string }>;
}) {
  const { foods, categories } = await getPublicMenu();
  const params = await searchParams;
  const initialTable = params.table ? normalizeTableCode(params.table) : "";
  const initialCategory =
    params.category && categories.includes(params.category)
      ? params.category
      : "All";
  const fromQr = params.source === "qr" || Boolean(initialTable);

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-gray-900">Menu</h1>
      <p className="mt-2 text-gray-600">
        Search or pick a category, then add what you like to your cart.
      </p>

      <div className="mt-8">
        <MenuBrowser
          foods={foods}
          categories={categories}
          initialTable={initialTable}
          initialCategory={initialCategory}
          fromQr={fromQr}
        />
      </div>
    </main>
  );
}
