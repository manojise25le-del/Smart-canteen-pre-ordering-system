"use client";

import { useState } from "react";
import Link from "next/link";
import { Flame, Plus } from "lucide-react";
import { useCart } from "@/components/CartProvider";
import { formatPrice } from "@/lib/format";
import type { FoodItem } from "@/types/food";

export default function FoodCard({ food }: { food: FoodItem }) {
  const { lines, addItem } = useCart();
  const [error, setError] = useState<string | null>(null);

  const detailsHref = `/food/${food.id}`;
  const inCart =
    lines.find((line) => line.food.id === food.id)?.quantity ?? 0;

  function handleAdd() {
    setError(addItem(food.id) ?? null);
  }

  return (
    <article className="group flex flex-col overflow-hidden rounded-2xl border border-orange-100 bg-white shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-md">
      <Link
        href={detailsHref}
        tabIndex={-1}
        aria-hidden="true"
        className="relative flex h-44 items-center justify-center overflow-hidden bg-orange-100 text-6xl"
      >
        {food.imagePreview ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={food.imagePreview}
            alt={food.name}
            className={`h-full w-full object-cover transition-transform duration-300 group-hover:scale-105 ${
              food.available ? "" : "grayscale-[40%]"
            }`}
          />
        ) : (
          food.emoji
        )}

        <span className="absolute left-2.5 top-2.5 rounded-full bg-white/90 px-2.5 py-0.5 text-xs font-medium text-gray-800 shadow-xs backdrop-blur-xs">
          {food.category}
        </span>

        {food.popular && food.available && (
          <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-orange-500 px-2.5 py-0.5 text-xs font-semibold text-white shadow-xs">
            <Flame size={12} aria-hidden="true" />
            Popular
          </span>
        )}

        {!food.available && (
          <span className="absolute inset-0 flex items-center justify-center bg-black/35">
            <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-bold uppercase tracking-wide text-gray-800 shadow-sm">
              Sold out
            </span>
          </span>
        )}
      </Link>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <h3 className="font-semibold text-gray-900">
            <Link href={detailsHref} className="hover:text-orange-600">
              {food.name}
            </Link>
          </h3>
          <span className="shrink-0 text-base font-bold text-orange-600">
            {formatPrice(food.price)}
          </span>
        </div>

        <p className="mt-1.5 flex-1 text-sm text-gray-600">{food.description}</p>

        <div className="mt-4 flex items-center justify-between gap-2 border-t border-orange-50 pt-3">
          <div className="flex flex-wrap items-center gap-2">
            <span
              className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                food.available
                  ? "bg-green-100 text-green-700"
                  : "bg-gray-100 text-gray-500"
              }`}
            >
              {food.available ? "Available" : "Sold out"}
            </span>
            <span
              aria-live="polite"
              className="text-xs font-semibold text-orange-700"
            >
              {inCart > 0 ? `${inCart} in cart` : ""}
            </span>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            disabled={!food.available}
            className="inline-flex items-center gap-1 rounded-xl bg-orange-500 px-3.5 py-2 text-sm font-semibold text-white transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-400"
          >
            <Plus size={16} aria-hidden="true" />
            Add
          </button>
        </div>

        {error && (
          <p role="alert" className="mt-2 text-xs text-red-600">
            {error}
          </p>
        )}
      </div>
    </article>
  );
}
