"use client";

import { Minus, Plus } from "lucide-react";

interface QuantitySelectorProps {
  value: number;
  onChange: (next: number) => void;
  min?: number;
  max?: number;
  disabled?: boolean;
}

export default function QuantitySelector({
  value,
  onChange,
  min = 1,
  max = 10,
  disabled = false,
}: QuantitySelectorProps) {
  return (
    <div
      className="inline-flex items-center rounded-lg border border-orange-200 bg-white"
      role="group"
      aria-label="Quantity"
    >
      <button
        type="button"
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={disabled || value <= min}
        aria-label="Decrease quantity"
        className="rounded-l-lg p-3 text-gray-700 transition-colors hover:bg-orange-50 disabled:cursor-not-allowed disabled:text-gray-300 disabled:hover:bg-transparent"
      >
        <Minus size={16} aria-hidden="true" />
      </button>

      <span
        className="w-10 text-center font-semibold text-gray-900"
        aria-live="polite"
      >
        {value}
      </span>

      <button
        type="button"
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={disabled || value >= max}
        aria-label="Increase quantity"
        className="rounded-r-lg p-3 text-gray-700 transition-colors hover:bg-orange-50 disabled:cursor-not-allowed disabled:text-gray-300 disabled:hover:bg-transparent"
      >
        <Plus size={16} aria-hidden="true" />
      </button>
    </div>
  );
}