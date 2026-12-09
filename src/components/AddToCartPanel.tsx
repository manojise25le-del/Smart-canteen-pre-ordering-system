"use client";

import { useState } from "react";
import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { useCart } from "@/components/CartProvider";
import QuantitySelector from "@/components/QuantitySelector";
import { formatPrice } from "@/lib/format";
import type { FoodItem } from "@/types/food";

interface PanelMessage {
  tone: "success" | "error";
  text: string;
}

export default function AddToCartPanel({ food }: { food: FoodItem }) {
  const { lines, addItem } = useCart();
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState<PanelMessage | null>(null);

  const total = food.price * quantity;
  const inCart =
    lines.find((line) => line.food.id === food.id)?.quantity ?? 0;

  function handleAdd() {
    const problem = addItem(food.id, quantity);
    if (problem) {
      setMessage({ tone: "error", text: problem });
      return;
    }
    setMessage({
      tone: "success",
      text: `Added ${quantity} × ${food.name} to your cart.`,
    });
    setQuantity(1);
  }

  return (
    <div className="mt-8 border-t border-orange-100 pt-6">
      {food.available ? (
        <>
          <div className="flex flex-wrap items-center gap-4">
            <QuantitySelector value={quantity} onChange={setQuantity} />
            <p className="text-gray-600">
              Total:{" "}
              <span className="text-xl font-bold text-gray-900">
                {formatPrice(total)}
              </span>
            </p>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-orange-500 px-6 py-3 font-semibold text-white transition-colors hover:bg-orange-600 sm:w-auto"
          >
            <ShoppingCart size={18} aria-hidden="true" />
            Add to cart
          </button>

          {inCart > 0 && (
            <p className="mt-3 text-sm text-gray-600">
              Already in your cart: {inCart}
            </p>
          )}

          {message && (
            <p
              role={message.tone === "error" ? "alert" : "status"}
              className={`mt-3 text-sm ${
                message.tone === "error" ? "text-red-600" : "text-green-700"
              }`}
            >
              {message.text}
              {message.tone === "success" && (
                <>
                  {" "}
                  <Link
                    href="/cart"
                    className="font-semibold underline hover:text-green-900"
                  >
                    View cart
                  </Link>
                </>
              )}
            </p>
          )}
        </>
      ) : (
        <div className="rounded-lg bg-gray-100 px-4 py-3 text-gray-600">
          This item is currently sold out. Please pick another dish from the
          menu.
        </div>
      )}
    </div>
  );
}
