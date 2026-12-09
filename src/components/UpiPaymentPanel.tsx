"use client";

import { useState } from "react";
import { Check, Copy, ExternalLink } from "lucide-react";
import QrCodeDisplay from "@/components/QrCodeDisplay";
import { formatPrice } from "@/lib/format";
import { UPI_MERCHANT, buildUpiPaymentUri } from "@/lib/upi";

interface UpiPaymentPanelProps {
  amount: number;
  note: string;
  utrValue?: string;
  onUtrChange?: (value: string) => void;
  onUpiAppOpened?: () => void;
  showUtrInput?: boolean;
  qrSize?: number;
}

export default function UpiPaymentPanel({
  amount,
  note,
  utrValue = "",
  onUtrChange,
  onUpiAppOpened,
  showUtrInput = true,
  qrSize = 156,
}: UpiPaymentPanelProps) {
  const [copied, setCopied] = useState(false);
  const upiUri = buildUpiPaymentUri({ amount, note });

  async function handleCopyUpiId() {
    try {
      await navigator.clipboard.writeText(UPI_MERCHANT.upiId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  }

  return (
    <div className="space-y-4">
      <div className="rounded-2xl border border-orange-100 bg-gradient-to-b from-slate-50 to-orange-50/40 p-4 text-center">
        {/* Merchant avatar + name matching UPI QR card */}
        <div className="flex items-center justify-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex h-8 w-8 items-center justify-center rounded-full bg-teal-600 text-sm font-bold text-white shadow-2xs"
          >
            {UPI_MERCHANT.initials}
          </span>
          <span className="text-base font-semibold text-gray-900">
            {UPI_MERCHANT.name}
          </span>
        </div>

        <p className="mt-2.5 text-[11px] font-semibold uppercase tracking-wide text-gray-500">
          Amount Payable
        </p>
        <p className="mt-0.5 text-3xl font-bold text-gray-900">
          {formatPrice(amount)}
        </p>

        {/* Scannable real UPI QR */}
        <div className="mx-auto mt-3.5 flex w-fit flex-col items-center rounded-2xl border border-gray-200 bg-white p-3 shadow-xs">
          <QrCodeDisplay
            value={upiUri}
            size={qrSize}
            alt={`UPI payment QR for ${UPI_MERCHANT.name} (${UPI_MERCHANT.upiId})`}
          />
          <div className="mt-2.5 flex items-center gap-1.5 rounded-lg bg-gray-50 px-2.5 py-1">
            <span className="font-mono text-xs font-semibold text-gray-800">
              UPI ID: {UPI_MERCHANT.upiId}
            </span>
            <button
              type="button"
              onClick={() => void handleCopyUpiId()}
              aria-label="Copy UPI ID"
              className="rounded p-1 text-gray-500 transition-colors hover:bg-gray-200 hover:text-gray-900"
            >
              {copied ? (
                <Check size={13} className="text-emerald-600" aria-hidden="true" />
              ) : (
                <Copy size={13} aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <p className="mt-3 text-xs text-gray-600">
          Scan with Google Pay, PhonePe, Paytm, or BHIM
        </p>

        <a
          href={upiUri}
          onClick={() => onUpiAppOpened?.()}
          className="mt-2.5 inline-flex items-center justify-center gap-1.5 rounded-xl border border-orange-200 bg-white px-4 py-2 text-xs font-semibold text-orange-700 shadow-2xs transition-colors hover:bg-orange-50"
        >
          <ExternalLink size={13} aria-hidden="true" />
          Open UPI App ({formatPrice(amount)})
        </a>
      </div>

      {showUtrInput && onUtrChange && (
        <div>
          <label
            htmlFor="upi-utr-input"
            className="block text-xs font-semibold text-gray-700"
          >
            UPI Transaction ID / UTR{" "}
            <span className="font-normal text-gray-400">(optional)</span>
          </label>
          <input
            id="upi-utr-input"
            type="text"
            value={utrValue}
            onChange={(e) => onUtrChange(e.target.value)}
            placeholder="e.g. 12-digit UTR from GPay / PhonePe"
            maxLength={36}
            className="mt-1 w-full rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs text-gray-900 placeholder:text-gray-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-100"
          />
          <p className="mt-1 text-[11px] text-gray-500">
            Paste your 12-digit UTR / Ref ID to auto-verify instantly, or pay
            via UPI app and return to generate your bill.
          </p>
        </div>
      )}
    </div>
  );
}
