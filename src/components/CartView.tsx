"use client";

import Link from "next/link";
import { ArrowLeft, ShoppingBag, Trash2 } from "lucide-react";
import CartItemRow from "@/components/CartItemRow";
import { useCart } from "@/components/CartProvider";
import { formatPrice } from "@/lib/format";

export default function CartView() {
  const {
    lines,
    itemCount,
    subtotal,
    total,
    isReady,
    setQuantity,
    removeItem,
    clearCart,
  } = useCart();

  // The saved cart is read in the browser, so wait for it.
  if (!isReady) {
    return (
      <p
        role="status"
        className="rounded-2xl border border-orange-100 bg-white px-6 py-16 text-center text-gray-600"
      >
        Loading your cart...
      </p>
    );
  }

  // Empty state
  if (lines.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-dashed border-orange-200 bg-white px-6 py-16 text-center">
        <ShoppingBag size={44} className="text-orange-400" aria-hidden="true" />
        <h2 className="mt-4 text-lg font-semibold text-gray-900">
          Your cart is empty
        </h2>
        <p className="mt-1 max-w-sm text-sm text-gray-600">
          Browse the menu and add something tasty.
        </p>
        <Link
          href="/menu"
          className="mt-6 rounded-lg bg-orange-500 px-6 py-3 font-semibold text-white transition-colors hover:bg-orange-600"
        >
          Browse menu
        </Link>
      </div>
    );
  }

  // An item can become sold out after it was added. It must be removed first.
  const soldOutLines = lines.filter((line) => !line.food.available);
  const hasSoldOut = soldOutLines.length > 0;

  function handleClear() {
    if (window.confirm("Remove all items from your cart?")) {
      clearCart();
    }
  }

  return (
    <div className="grid gap-8 lg:grid-cols-3">
      {/* Item list */}
      <div className="lg:col-span-2">
        <ul className="space-y-4">
          {lines.map((line) => (
            <CartItemRow
              key={line.food.id}
              food={line.food}
              quantity={line.quantity}
              onQuantityChange={(quantity) =>
                setQuantity(line.food.id, quantity)
              }
              onRemove={() => removeItem(line.food.id)}
            />
          ))}
        </ul>

        <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
          <Link
            href="/menu"
            className="inline-flex items-center gap-1 text-sm font-medium text-gray-600 hover:text-orange-600"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Continue shopping
          </Link>
          <button
            type="button"
            onClick={handleClear}
            className="inline-flex items-center gap-1 text-sm font-medium text-gray-500 hover:text-red-600"
          >
            <Trash2 size={16} aria-hidden="true" />
            Clear cart
          </button>
        </div>
      </div>

      {/* Order summary */}
      <aside className="h-fit rounded-2xl border border-orange-100 bg-white p-6 shadow-sm lg:sticky lg:top-24">
        <h2 className="text-lg font-semibold text-gray-900">Order summary</h2>

        <dl className="mt-4 space-y-3 text-sm">
          <div className="flex justify-between">
            <dt className="text-gray-600">Items</dt>
            <dd className="font-medium text-gray-900">{itemCount}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-gray-600">Subtotal</dt>
            <dd className="font-medium text-gray-900">
              {formatPrice(subtotal)}
            </dd>
          </div>
          <div className="flex justify-between border-t border-orange-100 pt-3 text-base">
            <dt className="font-bold text-gray-900">Total</dt>
            <dd className="font-bold text-gray-900">{formatPrice(total)}</dd>
          </div>
        </dl>

        {hasSoldOut ? (
          <>
            <p
              role="alert"
              className="mt-6 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900"
            >
              {soldOutLines.map((line) => line.food.name).join(", ")}{" "}
              {soldOutLines.length === 1 ? "is" : "are"} sold out. Remove{" "}
              {soldOutLines.length === 1 ? "it" : "them"} to continue.
            </p>
            <button
              type="button"
              disabled
              className="mt-3 block w-full cursor-not-allowed rounded-lg bg-gray-200 px-6 py-3 text-center font-semibold text-gray-400"
            >
              Proceed to checkout
            </button>
          </>
        ) : (
          <Link
            href="/checkout"
            className="mt-6 block rounded-lg bg-orange-500 px-6 py-3 text-center font-semibold text-white transition-colors hover:bg-orange-600"
          >
            Proceed to checkout
          </Link>
        )}
        <p className="mt-3 text-center text-xs text-gray-500">
          You can pay with UPI or at the counter at checkout.
        </p>
      </aside>
    </div>
  );
}