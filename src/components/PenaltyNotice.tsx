"use client";

import {
  Banknote,
  Check,
  Clock,
  Info,
  RefreshCw,
  ShieldCheck,
  Smartphone,
} from "lucide-react";
import UpiPaymentPanel from "@/components/UpiPaymentPanel";
import { formatPrice } from "@/lib/format";
import { formatDateValue } from "@/lib/order-format";
import type { PenaltyCheck } from "@/lib/use-penalty-check";

const messageStyles = {
  info: "bg-blue-50 text-blue-800",
  success: "bg-green-50 text-green-800",
  error: "bg-red-50 text-red-800",
};

const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:opacity-60";
const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-lg border border-amber-300 bg-white px-4 py-2.5 text-sm font-semibold text-gray-800 transition-colors hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60";

export default function PenaltyNotice({ penalty }: { penalty: PenaltyCheck }) {
  const {
    penalties,
    total,
    blocked,
    step,
    message,
    loading,
    goToStep,
    checkAgain,
    payWithUpi,
  } = penalty;

  if (!blocked && !message) return null;

  return (
    <div className="space-y-4">
      {blocked ? (
        <section
          aria-labelledby="penalty-title"
          className="rounded-2xl border border-amber-200 bg-amber-50 p-6"
        >
          <div className="flex items-start gap-3">
            <Info
              size={22}
              className="mt-0.5 shrink-0 text-amber-700"
              aria-hidden="true"
            />

            <div className="flex-1">
              <h2
                id="penalty-title"
                className="text-lg font-semibold text-amber-900"
              >
                You have an unpaid penalty of {formatPrice(total)}
              </h2>
              <p className="mt-1 text-sm text-amber-900">
                These counter orders were not collected. Settle the penalty to
                unlock ordering.
              </p>

              <ul className="mt-3 space-y-1 text-sm text-amber-900">
                {penalties.map((item) => (
                  <li key={item.id} className="flex justify-between gap-3">
                    <span>
                      Order #{item.orderNumber} (not collected,{" "}
                      {formatDateValue(item.missedDate)})
                    </span>
                    <span className="font-semibold">
                      {formatPrice(item.amount)}
                    </span>
                  </li>
                ))}
              </ul>

              {step === "choose" && (
                <div className="mt-4 flex flex-col gap-3 sm:flex-row">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => goToStep("upi")}
                    className={primaryButton}
                  >
                    <Smartphone size={16} aria-hidden="true" />
                    Pay {formatPrice(total)} with UPI
                  </button>
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => goToStep("counter")}
                    className={secondaryButton}
                  >
                    <Banknote size={16} aria-hidden="true" />
                    Pay at counter
                  </button>
                </div>
              )}

              {step === "upi" && (
                <div className="mt-4 rounded-xl border border-amber-200 bg-white p-4">
                  <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
                    <ShieldCheck
                      size={18}
                      className="text-orange-600"
                      aria-hidden="true"
                    />
                    UPI Penalty Settlement — {formatPrice(total)}
                  </div>
                  <div className="mt-3">
                    <UpiPaymentPanel
                      amount={total}
                      note="Arsh-Foods-Penalty"
                      showUtrInput={false}
                      qrSize={136}
                    />
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => void payWithUpi("success")}
                      className={primaryButton}
                    >
                      {loading
                        ? "Verifying..."
                        : `Confirm & Pay ${formatPrice(total)}`}
                    </button>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => goToStep("choose")}
                      className="text-sm font-medium text-amber-900 underline hover:text-amber-700"
                    >
                      Back to payment options
                    </button>
                  </div>
                </div>
              )}

              {step === "counter" && (
                <div className="mt-4">
                  <p className="flex items-start gap-2 rounded-lg bg-white px-4 py-3 text-sm text-gray-700">
                    <Clock
                      size={16}
                      className="mt-0.5 shrink-0 text-amber-700"
                      aria-hidden="true"
                    />
                    <span>
                      <span className="font-semibold">
                        Waiting for counter verification.
                      </span>{" "}
                      Pay {formatPrice(total)} at the Arsh Foods counter. Staff
                      can mark it paid in Arsh Foods Admin &rarr; Penalties,
                      then click Check again below.
                    </span>
                  </p>
                  <div className="mt-3 flex flex-wrap items-center gap-4">
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => void checkAgain()}
                      className={primaryButton}
                    >
                      <RefreshCw size={16} aria-hidden="true" />
                      {loading ? "Checking..." : "Check again"}
                    </button>
                    <button
                      type="button"
                      disabled={loading}
                      onClick={() => goToStep("choose")}
                      className="text-sm font-medium text-amber-900 underline hover:text-amber-700"
                    >
                      Back to payment options
                    </button>
                  </div>
                </div>
              )}

              {message && (
                <p
                  role="status"
                  className={`mt-4 rounded-lg px-4 py-3 text-sm ${messageStyles[message.tone]}`}
                >
                  {message.text}
                </p>
              )}
            </div>
          </div>
        </section>
      ) : message ? (
        <p
          role="status"
          className={`flex items-start gap-2 rounded-xl px-4 py-3 text-sm ${messageStyles[message.tone]}`}
        >
          <Check size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          {message.text}
        </p>
      ) : null}
    </div>
  );
}
