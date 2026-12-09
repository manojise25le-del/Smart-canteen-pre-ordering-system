import type { Metadata } from "next";
import CheckoutForm from "@/components/CheckoutForm";

export const metadata: Metadata = {
  title: "Checkout | Smart Canteen",
  description: "Choose your pickup time and pay for your order.",
};

export default function CheckoutPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <h1 className="text-3xl font-bold text-gray-900">Checkout</h1>

      <div className="mt-8">
        <CheckoutForm />
      </div>
    </main>
  );
}