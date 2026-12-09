"use client";

import { Banknote, ShieldCheck, Smartphone } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { UPI_MERCHANT } from "@/lib/upi";
import type { PaymentMethodType } from "@/types/order";

interface PaymentMethodProps {
  value: PaymentMethodType;
  onChange: (method: PaymentMethodType) => void;
}

const options: {
  value: PaymentMethodType;
  title: string;
  text: string;
  Icon: LucideIcon;
}[] = [
  {
    value: "UPI",
    title: "Pay Online with UPI (GPay / PhonePe / Paytm)",
    text: `Instant QR & UPI ID payment to ${UPI_MERCHANT.name} (${UPI_MERCHANT.upiId})`,
    Icon: Smartphone,
  },
  {
    value: "COUNTER",
    title: "Pay at counter",
    text: "Pay when you collect your order",
    Icon: Banknote,
  },
];

export default function PaymentMethod({ value, onChange }: PaymentMethodProps) {
  return (
    <fieldset>
      <legend className="sr-only">Payment method</legend>

      <div className="space-y-3">
        {options.map(({ value: optionValue, title, text, Icon }) => {
          const isSelected = value === optionValue;

          return (
            <label
              key={optionValue}
              htmlFor={`payment-${optionValue}`}
              className={`flex cursor-pointer items-start gap-3 rounded-xl border-2 p-4 transition-colors focus-within:ring-2 focus-within:ring-orange-200 ${
                isSelected
                  ? "border-orange-500 bg-orange-50"
                  : "border-orange-100 bg-white hover:bg-orange-50"
              }`}
            >
              <input
                id={`payment-${optionValue}`}
                type="radio"
                name="paymentMethod"
                value={optionValue}
                checked={isSelected}
                onChange={() => onChange(optionValue)}
                className="mt-1 h-4 w-4 accent-orange-500"
              />
              <span>
                <span className="flex items-center gap-2 font-semibold text-gray-900">
                  <Icon size={18} aria-hidden="true" />
                  {title}
                </span>
                <span className="mt-1 block text-sm text-gray-600">{text}</span>
              </span>
            </label>
          );
        })}
      </div>

      {value === "UPI" ? (
        <p className="mt-3 flex items-start gap-2 text-sm text-gray-500">
          <ShieldCheck
            size={16}
            className="mt-0.5 shrink-0"
            aria-hidden="true"
          />
          You will complete the payment on a secure payment page. We never ask
          for or store your UPI PIN.
        </p>
      ) : (
        <p className="mt-3 text-sm text-gray-500">
          No online payment now. Your order is confirmed right away, and you pay
          at the counter when you collect it. If you don&apos;t collect it, a
          penalty equal to the order value must be paid before you can place
          another order.
        </p>
      )}
    </fieldset>
  );
}