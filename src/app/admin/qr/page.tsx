import type { Metadata } from "next";
import QrGeneratorStudio from "@/components/QrGeneratorStudio";
import { getPublicMenu } from "@/lib/server/store";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Menu QR Codes | Arsh Foods Admin",
  description:
    "Create and download table QR standees that open the menu directly for customers.",
};

export default async function AdminQrPage() {
  const { categories } = await getPublicMenu();

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">
          Menu &amp; Table QR Generator
        </h1>
        <p className="mt-1 text-sm text-gray-600">
          Print table tents or counter posters so customers scan once and open
          the menu directly.
        </p>
      </div>

      <QrGeneratorStudio categories={categories} variant="admin" />
    </div>
  );
}
