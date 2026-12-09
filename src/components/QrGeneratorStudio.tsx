"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  Info,
  Printer,
  QrCode,
  Sparkles,
  UtensilsCrossed,
} from "lucide-react";
import QrCodeDisplay from "@/components/QrCodeDisplay";
import {
  buildMenuOrderPath,
  buildMenuOrderUrl,
  normalizeTableCode,
} from "@/lib/table-qr";

const TABLE_PRESETS = [
  { label: "Main Counter (All)", code: "" },
  { label: "Table 01", code: "TBL-01" },
  { label: "Table 02", code: "TBL-02" },
  { label: "Table 04", code: "TBL-04" },
  { label: "Patio Zone", code: "PATIO-1" },
];

const QUICK_TABLE_SHEET = ["TBL-01", "TBL-02", "TBL-03", "TBL-04"];

export default function QrGeneratorStudio({
  categories,
  variant = "public",
}: {
  categories: string[];
  variant?: "public" | "admin";
}) {
  const [origin, setOrigin] = useState("");
  const [tableCode, setTableCode] = useState("TBL-04");
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [headline, setHeadline] = useState("Scan to Order Fresh Food");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setOrigin(window.location.origin);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  const normalizedTable = normalizeTableCode(tableCode);
  const relativeMenuPath = buildMenuOrderPath({
    table: normalizedTable,
    category: selectedCategory,
    includeQrSource: true,
  });
  const fullTargetUrl = buildMenuOrderUrl(origin || "http://localhost:3001", {
    table: normalizedTable,
    category: selectedCategory,
    includeQrSource: true,
  });

  const isLocalhostOrigin =
    origin.includes("localhost") || origin.includes("127.0.0.1");

  async function handleCopyUrl() {
    try {
      await navigator.clipboard.writeText(fullTargetUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  }

  async function handleDownloadQr(targetUrl: string, fileSuffix: string) {
    try {
      const pngDataUrl = await QRCode.toDataURL(targetUrl, {
        width: 720,
        margin: 2,
        errorCorrectionLevel: "M",
        color: {
          dark: "#1c1917",
          light: "#ffffff",
        },
      });
      const link = document.createElement("a");
      link.href = pngDataUrl;
      link.download = `smart-canteen-qr-${fileSuffix.toLowerCase()}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      // Ignore if generation failed
    }
  }

  return (
    <div className="space-y-8">
      {/* Main Studio Grid */}
      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left Controls */}
        <section className="space-y-6 rounded-3xl border border-orange-100 bg-white p-6 shadow-sm lg:col-span-6">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700">
              <QrCode size={14} aria-hidden="true" />
              Direct Menu Ordering QR
            </span>
            <h2 className="mt-3 text-xl font-bold text-gray-900">
              Customize your scan-to-order QR
            </h2>
            <p className="mt-1 text-sm text-gray-600">
              Customers scan this code with their phone camera to open the live
              menu and place orders directly without searching for a URL.
            </p>
          </div>

          {/* Quick table presets */}
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">
              Quick Presets
            </p>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {TABLE_PRESETS.map((preset) => {
                const active = normalizedTable === preset.code;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => setTableCode(preset.code)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                      active
                        ? "border-orange-500 bg-orange-500 text-white"
                        : "border-orange-200 bg-orange-50/40 text-gray-700 hover:bg-orange-100"
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="qr-table-code"
                className="block text-sm font-medium text-gray-800"
              >
                Table / Counter Code{" "}
                <span className="font-normal text-gray-400">(optional)</span>
              </label>
              <input
                id="qr-table-code"
                type="text"
                value={tableCode}
                onChange={(e) => setTableCode(e.target.value)}
                placeholder="e.g. TBL-04"
                className="mt-1.5 w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-orange-500 focus:outline-none focus:ring-3 focus:ring-orange-100"
              />
              <p className="mt-1 text-xs text-gray-500">
                Pre-fills Table / Member Code automatically at checkout.
              </p>
            </div>

            <div>
              <label
                htmlFor="qr-category"
                className="block text-sm font-medium text-gray-800"
              >
                Opening Menu Filter
              </label>
              <select
                id="qr-category"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-orange-500 focus:outline-none focus:ring-3 focus:ring-orange-100"
              >
                <option value="All">All Menu Categories</option>
                {categories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat} only
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-gray-500">
                Choose All or jump straight to Drinks / Breakfast.
              </p>
            </div>
          </div>

          <div>
            <label
              htmlFor="qr-headline"
              className="block text-sm font-medium text-gray-800"
            >
              Standee Poster Headline
            </label>
            <input
              id="qr-headline"
              type="text"
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
              maxLength={48}
              className="mt-1.5 w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm text-gray-900 focus:border-orange-500 focus:outline-none focus:ring-3 focus:ring-orange-100"
            />
          </div>

          <div>
            <label
              htmlFor="qr-base-url"
              className="block text-sm font-medium text-gray-800"
            >
              Base URL (for phone camera scanning)
            </label>
            <input
              id="qr-base-url"
              type="url"
              value={origin}
              onChange={(e) => setOrigin(e.target.value)}
              placeholder="http://192.168.1.10:3001"
              className="mt-1.5 w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 font-mono text-xs text-gray-800 focus:border-orange-500 focus:outline-none focus:ring-3 focus:ring-orange-100"
            />
            {isLocalhostOrigin && (
              <div className="mt-2 space-y-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                <p className="flex items-start gap-1.5">
                  <Info
                    size={14}
                    className="mt-0.5 shrink-0 text-amber-700"
                    aria-hidden="true"
                  />
                  <span>
                    Currently encoding <strong>localhost</strong>, which phones
                    cannot open directly over mobile data or Wi-Fi.
                  </span>
                </p>
                <button
                  type="button"
                  onClick={() =>
                    setOrigin("https://smart-canteen-pre-ordering.vercel.app")
                  }
                  className="rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-amber-800"
                >
                  Use Live URL (smart-canteen-pre-ordering.vercel.app)
                </button>
              </div>
            )}
          </div>

          {/* Encoded destination summary */}
          <div className="rounded-2xl border border-gray-200 bg-gray-50 p-3.5">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-500">
              Encoded QR Destination
            </p>
            <p className="mt-1 break-all font-mono text-xs font-medium text-gray-800">
              {fullTargetUrl}
            </p>
          </div>
        </section>

        {/* Right Branded Printable Standee Preview */}
        <section className="flex flex-col items-center justify-between rounded-3xl border border-orange-200 bg-gradient-to-br from-orange-50 via-white to-amber-50/70 p-6 shadow-md sm:p-8 lg:col-span-6">
          <div className="w-full max-w-sm overflow-hidden rounded-3xl border border-orange-200 bg-white shadow-lg">
            {/* Dark header band */}
            <div className="bg-gradient-to-r from-stone-900 to-orange-950 px-6 py-5 text-center text-white">
              <div className="inline-flex items-center gap-2 text-sm font-bold">
                <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-orange-500 text-white">
                  <UtensilsCrossed size={15} aria-hidden="true" />
                </span>
                Smart Canteen
              </div>
              <h3 className="mt-2.5 text-lg font-bold tracking-tight">
                {headline.trim() || "Scan to Order Fresh Food"}
              </h3>
              <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold text-orange-200">
                  <Sparkles size={11} aria-hidden="true" />
                  {normalizedTable
                    ? `Table / Zone: ${normalizedTable}`
                    : "Direct Counter Menu"}
                </span>
                {selectedCategory !== "All" && (
                  <span className="rounded-full bg-orange-500 px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    {selectedCategory}
                  </span>
                )}
              </div>
            </div>

            {/* Scannable QR canvas */}
            <div className="flex flex-col items-center px-6 py-6 text-center">
              <div className="rounded-2xl border-2 border-orange-100 bg-white p-3 shadow-xs">
                <QrCodeDisplay
                  value={fullTargetUrl}
                  size={210}
                  alt={`QR code opening ${relativeMenuPath}`}
                />
              </div>

              <ol className="mt-5 grid w-full grid-cols-3 gap-2 text-[11px] font-medium text-gray-600">
                <li className="rounded-lg bg-orange-50/80 px-2 py-2">
                  <span className="block font-bold text-orange-600">1. Scan</span>
                  Camera
                </li>
                <li className="rounded-lg bg-orange-50/80 px-2 py-2">
                  <span className="block font-bold text-orange-600">2. Order</span>
                  Pick Dishes
                </li>
                <li className="rounded-lg bg-orange-50/80 px-2 py-2">
                  <span className="block font-bold text-orange-600">3. Pickup</span>
                  Skip Queue
                </li>
              </ol>
            </div>
          </div>

          {/* Primary test / download / copy / print controls */}
          <div className="mt-6 flex w-full max-w-sm flex-wrap gap-2.5 print:hidden">
            <Link
              href={relativeMenuPath}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors hover:bg-orange-600"
            >
              <ExternalLink size={15} aria-hidden="true" />
              Test Scan (Open Menu)
            </Link>
            <button
              type="button"
              onClick={() =>
                void handleDownloadQr(
                  fullTargetUrl,
                  normalizedTable || "main-menu",
                )
              }
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-orange-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 transition-colors hover:bg-orange-50"
            >
              <Download size={15} aria-hidden="true" />
              PNG
            </button>
            <button
              type="button"
              onClick={() => void handleCopyUrl()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50"
            >
              {copied ? (
                <>
                  <Check size={15} className="text-emerald-600" aria-hidden="true" />
                  Copied
                </>
              ) : (
                <>
                  <Copy size={15} aria-hidden="true" />
                  Copy
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-50"
            >
              <Printer size={15} aria-hidden="true" />
              Print
            </button>
          </div>
        </section>
      </div>

      {/* Multi-Table Printable QR Cards */}
      <section className="rounded-3xl border border-orange-100 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              Ready-to-Use Table QR Codes
            </h2>
            <p className="text-sm text-gray-600">
              Each table QR opens the menu directly and attaches its table code
              to checkout automatically.
            </p>
          </div>
          {variant === "public" && (
            <Link
              href="/admin/qr"
              className="text-xs font-semibold text-orange-600 hover:text-orange-700"
            >
              Manage in Staff Portal &rarr;
            </Link>
          )}
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {QUICK_TABLE_SHEET.map((code) => {
            const path = buildMenuOrderPath({
              table: code,
              includeQrSource: true,
            });
            const url = buildMenuOrderUrl(origin || "http://localhost:3001", {
              table: code,
              includeQrSource: true,
            });
            return (
              <div
                key={code}
                className="flex flex-col items-center rounded-2xl border border-orange-100 bg-orange-50/40 p-4 text-center"
              >
                <span className="rounded-full bg-white px-3 py-0.5 text-xs font-bold text-gray-900 shadow-2xs">
                  Table {code}
                </span>
                <div className="mt-3 rounded-xl border border-orange-100 bg-white p-2">
                  <QrCodeDisplay
                    value={url}
                    size={132}
                    alt={`QR code for ${code}`}
                  />
                </div>
                <div className="mt-3 flex w-full gap-2">
                  <Link
                    href={path}
                    className="flex-1 rounded-lg bg-orange-500 px-2.5 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-orange-600"
                  >
                    Open Menu
                  </Link>
                  <button
                    type="button"
                    onClick={() => void handleDownloadQr(url, code)}
                    aria-label={`Download QR for ${code}`}
                    className="rounded-lg border border-orange-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-gray-700 transition-colors hover:bg-orange-50"
                  >
                    <Download size={13} aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
