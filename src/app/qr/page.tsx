import type { Metadata } from "next";
import QrGeneratorStudio from "@/components/QrGeneratorStudio";
import { getPublicMenu } from "@/lib/server/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Scan & Order QR | Smart Canteen",
  description:
    "Generate and print scannable QR codes that open the Smart Canteen menu for direct table and counter ordering.",
};

export default async function PublicQrPage() {
  const { categories } = await getPublicMenu();

  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">
          Menu Order QR Generator
        </h1>
        <p className="mt-2 max-w-2xl text-gray-600">
          Generate instant table or counter QR standees. Scanning any QR code
          opens the live menu directly so customers can add dishes and order in
          seconds.
        </p>
      </div>

      <QrGeneratorStudio categories={categories} variant="public" />
    </main>
  );
}
