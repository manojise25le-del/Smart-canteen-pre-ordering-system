"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { QrCode, Search, SearchX, X } from "lucide-react";
import FoodCard from "@/components/FoodCard";
import {
  clearScannedTableCode,
  readScannedTableCode,
  saveScannedTableCode,
} from "@/lib/table-qr";
import type { FoodItem } from "@/types/food";

export default function MenuBrowser({
  foods,
  categories,
  initialTable = "",
  initialCategory = "All",
  fromQr = false,
}: {
  foods: FoodItem[];
  categories: string[];
  initialTable?: string;
  initialCategory?: string;
  fromQr?: boolean;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>(initialCategory);
  const [activeTable, setActiveTable] = useState<string>(initialTable);
  const [dismissedBanner, setDismissedBanner] = useState(false);

  useEffect(() => {
    if (initialTable) {
      saveScannedTableCode(initialTable);
      return;
    }
    const timer = setTimeout(() => {
      const saved = readScannedTableCode();
      if (saved) setActiveTable(saved);
    }, 0);
    return () => clearTimeout(timer);
  }, [initialTable]);

  function handleClearTable() {
    clearScannedTableCode();
    setActiveTable("");
    setDismissedBanner(true);
  }

  const filters = ["All", ...categories];
  const normalizedQuery = query.trim().toLowerCase();

  const visibleFoods = foods.filter((food) => {
    const matchesCategory = category === "All" || food.category === category;
    const matchesSearch =
      normalizedQuery === "" ||
      food.name.toLowerCase().includes(normalizedQuery) ||
      food.description.toLowerCase().includes(normalizedQuery);

    return matchesCategory && matchesSearch;
  });

  function clearFilters() {
    setQuery("");
    setCategory("All");
  }

  const showQrBanner = !dismissedBanner && (fromQr || Boolean(activeTable));

  return (
    <div>
      {showQrBanner && (
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-orange-200 bg-gradient-to-r from-orange-50 to-amber-50 px-4 py-3 text-sm text-gray-800 shadow-2xs">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-orange-500 text-white">
              <QrCode size={18} aria-hidden="true" />
            </span>
            <div>
              <p className="font-semibold text-gray-900">
                {activeTable
                  ? `QR Menu Active · Ordering for ${activeTable}`
                  : "QR Menu Scan Active · Direct Ordering"}
              </p>
              <p className="text-xs text-gray-600">
                {activeTable
                  ? `Add dishes below — ${activeTable} will pre-fill automatically at checkout.`
                  : "Pick your dishes below, choose a pickup slot, and confirm in seconds."}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/qr"
              className="rounded-lg border border-orange-200 bg-white px-3 py-1.5 text-xs font-semibold text-orange-700 transition-colors hover:bg-orange-100"
            >
              View QR Studio
            </Link>
            {activeTable ? (
              <button
                type="button"
                onClick={handleClearTable}
                aria-label="Clear scanned table"
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs font-medium text-gray-500 hover:bg-white hover:text-gray-800"
              >
                <X size={14} aria-hidden="true" />
                Clear table
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setDismissedBanner(true)}
                aria-label="Dismiss banner"
                className="rounded-lg p-1 text-gray-400 hover:bg-white hover:text-gray-700"
              >
                <X size={15} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      )}

      <div className="relative">
        <label htmlFor="menu-search" className="sr-only">
          Search food
        </label>
        <Search
          size={18}
          aria-hidden="true"
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
        />
        <input
          id="menu-search"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search for dosa, chai, thali..."
          className="w-full rounded-xl border border-orange-200 bg-white py-3 pl-10 pr-4 text-gray-900 placeholder:text-gray-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200"
        />
      </div>

      <div
        className="mt-4 flex gap-2 overflow-x-auto pb-1"
        role="group"
        aria-label="Filter by category"
      >
        {filters.map((filter) => {
          const isSelected = filter === category;
          return (
            <button
              key={filter}
              type="button"
              onClick={() => setCategory(filter)}
              aria-pressed={isSelected}
              className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                isSelected
                  ? "border-orange-500 bg-orange-500 text-white"
                  : "border-orange-200 bg-white text-gray-700 hover:bg-orange-50"
              }`}
            >
              {filter}
            </button>
          );
        })}
      </div>

      <p className="mt-6 text-sm text-gray-500" aria-live="polite">
        Showing {visibleFoods.length} of {foods.length} items
      </p>

      {visibleFoods.length > 0 ? (
        <div className="mt-4 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visibleFoods.map((food) => (
            <FoodCard key={food.id} food={food} />
          ))}
        </div>
      ) : (
        <div className="mt-8 flex flex-col items-center rounded-2xl border border-dashed border-orange-200 bg-white px-6 py-16 text-center">
          <SearchX size={40} className="text-orange-400" aria-hidden="true" />
          <h2 className="mt-4 text-lg font-semibold text-gray-900">
            No matching dishes
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            Try a different keyword or reset your category filter.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className="mt-4 rounded-lg border border-orange-200 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-orange-50"
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}
