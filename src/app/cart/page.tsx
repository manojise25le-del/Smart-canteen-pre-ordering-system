import type { Metadata } from "next";
import CartView from "@/components/CartView";

export const metadata: Metadata = {
  title: "Your Cart | Smart Canteen",
  description: "Review the food in your cart before checkout.",
};

export default function CartPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-gray-900">Your cart</h1>

      <div className="mt-8">
        <CartView />
      </div>
    </main>
  );
}