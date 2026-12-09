"use client";

import Link from "next/link";
import { Trash2 } from "lucide-react";
import { MAX_QUANTITY } from "@/components/CartProvider";
import QuantitySelector from "@/components/QuantitySelector";
import { formatPrice } from "@/lib/format";
import type { FoodItem } from "@/types/food";

interface CartItemRowProps {
  food: FoodItem;
  quantity: number;
  onQuantityChange: (quantity: number) => void;
  onRemove: () => void;
}

export default function CartItemRow({
  food,
  quantity,
  onQuantityChange,
  onRemove,
}: CartItemRowProps) {
  return (
    <li className="rounded-2xl border border-orange-100 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <Link
            href={`/food/${food.id}`}
            tabIndex={-1}
            className="flex h-16 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-orange-100 text-3xl"
          >
            {food.imagePreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={food.imagePreview}
                alt={food.name}
                className="h-full w-full object-cover"
              />
            ) : (
              food.emoji
            )}
          </Link>
          <div className="min-w-0">
            <h3 className="font-semibold text-gray-900">
              <Link href={`/food/${food.id}`} className="hover:text-orange-600">
                {food.name}
              </Link>
            </h3>
            <p className="text-sm text-gray-500">
              {formatPrice(food.price)} each
            </p>
            {!food.available && (
              <p className="text-sm font-medium text-red-600">
                Sold out. Remove it to continue.
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-between gap-2 sm:justify-end sm:gap-4">
          <QuantitySelector
            value={quantity}
            onChange={onQuantityChange}
            max={MAX_QUANTITY}
          />
          <p className="w-16 text-right font-semibold text-gray-900">
            {formatPrice(food.price * quantity)}
          </p>
          <button
            type="button"
            onClick={onRemove}
            aria-label={`Remove ${food.name} from cart`}
            className="rounded-lg p-2 text-gray-400 transition-colors hover:bg-red-50 hover:text-red-600"
          >
            <Trash2 size={18} aria-hidden="true" />
          </button>
        </div>
      </div>
    </li>
  );
}
