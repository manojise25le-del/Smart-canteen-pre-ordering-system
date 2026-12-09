"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Loader2,
  Lock,
  ShieldCheck,
  ShoppingBag,
  Smartphone,
  UserCheck,
  X,
} from "lucide-react";
import { useAuth } from "@/components/AuthProvider";
import { useCart } from "@/components/CartProvider";
import FormField from "@/components/FormField";
import OrderSummary from "@/components/OrderSummary";
import PaymentMethod from "@/components/PaymentMethod";
import PenaltyNotice from "@/components/PenaltyNotice";
import UpiPaymentPanel from "@/components/UpiPaymentPanel";
import { formatPrice } from "@/lib/format";
import {
  PICKUP_HOURS_TEXT,
  PICKUP_RULES,
  getPickupDates,
  getPickupSlots,
} from "@/lib/pickup";
import type { PickupOption } from "@/lib/pickup";
import { readScannedTableCode } from "@/lib/table-qr";
import { saveClientOrderSnapshot } from "@/lib/client-orders";
import { usePenaltyCheck } from "@/lib/use-penalty-check";
import { NOTES_MAX_LENGTH, validateCheckout } from "@/lib/validations/checkout";
import type {
  CheckoutErrors,
  CheckoutValues,
} from "@/lib/validations/checkout";
import type { Order } from "@/types/order";

const initialValues: CheckoutValues = {
  fullName: "",
  phone: "",
  employeeId: "",
  pickupDate: "",
  pickupTime: "",
  notes: "",
  paymentMethod: "UPI",
};

const cardClass =
  "rounded-2xl border border-orange-100 bg-white p-6 shadow-sm";

export default function CheckoutForm() {
  const router = useRouter();
  const { user, login } = useAuth();
  const { lines, total, isReady: cartReady, clearCart } = useCart();

  const [values, setValues] = useState<CheckoutValues>(initialValues);
  const [touched, setTouched] = useState<Partial<Record<keyof CheckoutValues, boolean>>>({});
  const [errors, setErrors] = useState<CheckoutErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [pendingUpiOrder, setPendingUpiOrder] = useState<Order | null>(null);
  const [upiBusy, setUpiBusy] = useState(false);
  const [upiVerifyingLabel, setUpiVerifyingLabel] = useState<string | null>(null);
  const [upiRef, setUpiRef] = useState("");
  const [autoVerifySeconds, setAutoVerifySeconds] = useState<number | null>(
    null,
  );
  const launchedUpiAppRef = useRef(false);

  const penalty = usePenaltyCheck();
  const [now, setNow] = useState<Date | null>(null);
  const [scannedTable, setScannedTable] = useState("");

  useEffect(() => {
    const update = () => {
      setNow(new Date());
      setScannedTable(readScannedTableCode());
    };
    const first = setTimeout(update, 0);
    const timer = setInterval(update, 60 * 1000);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, []);

  const effectiveValues: CheckoutValues = {
    ...values,
    fullName: touched.fullName ? values.fullName : (user?.fullName ?? values.fullName),
    phone: touched.phone ? values.phone : (user?.phone ?? values.phone),
    employeeId: touched.employeeId
      ? values.employeeId
      : (user?.employeeId || scannedTable || values.employeeId),
  };

  const dateOptions = now ? getPickupDates(now) : [];
  const timeOptions =
    now && effectiveValues.pickupDate
      ? getPickupSlots(effectiveValues.pickupDate, now)
      : [];
  const hasErrors = Object.keys(errors).length > 0;

  function setField(name: keyof CheckoutValues, value: string) {
    setTouched((current) => ({ ...current, [name]: true }));
    setValues((current) => ({
      ...current,
      [name]: value,
      ...(name === "pickupDate" ? { pickupTime: "" } : {}),
    }));
    setErrors((current) => {
      const next = { ...current };
      delete next[name];
      if (name === "pickupDate") delete next.pickupTime;
      return next;
    });
    setServerError(null);
  }

  async function handleDemoUserSignIn() {
    setServerError(null);
    const res = await login("aarav@example.com", "Customer@123", "user");
    if (!res.ok) {
      setServerError(res.error);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (penalty.blocked || submitting) return;

    const checkTime = new Date();
    setNow(checkTime);
    const foundErrors = validateCheckout(effectiveValues, checkTime);
    setErrors(foundErrors);
    if (Object.keys(foundErrors).length > 0) return;

    setSubmitting(true);
    setServerError(null);

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...effectiveValues,
          items: lines.map((line) => ({
            foodId: line.food.id,
            quantity: line.quantity,
          })),
        }),
      });
      const data = (await res.json()) as {
        order?: Order;
        error?: string;
        fieldErrors?: CheckoutErrors;
      };

      if (!res.ok || !data.order) {
        if (data.fieldErrors) setErrors(data.fieldErrors);
        setServerError(data.error ?? "Unable to place your order");
        return;
      }

      if (effectiveValues.paymentMethod === "COUNTER") {
        saveClientOrderSnapshot(data.order);
        clearCart();
        const suffix = data.order.passToken
          ? `?p=${encodeURIComponent(data.order.passToken)}`
          : "";
        router.push(`/order-confirmation/${data.order.id}${suffix}`);
        return;
      }

      saveClientOrderSnapshot(data.order);
      setUpiRef("");
      setUpiVerifyingLabel(null);
      setAutoVerifySeconds(null);
      launchedUpiAppRef.current = false;
      setPendingUpiOrder(data.order);
    } catch {
      setServerError("Network error while placing order. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  const completeUpiPayment = useCallback(
    async (outcome: "success" | "fail", withDelay = false) => {
      if (!pendingUpiOrder || upiBusy) return;
      setAutoVerifySeconds(null);
      setUpiBusy(true);
      if (outcome === "success") {
        setUpiVerifyingLabel(
          withDelay
            ? "Verifying UPI payment & generating bill..."
            : "Confirming payment & generating bill...",
        );
      }
      try {
        if (withDelay) {
          await new Promise((resolve) => setTimeout(resolve, 750));
        }
        const res = await fetch("/api/payments/confirm", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            orderId: pendingUpiOrder.id,
            outcome,
            passToken: pendingUpiOrder.passToken,
            transactionRef:
              outcome === "success" ? upiRef.trim() || undefined : undefined,
          }),
        });
        const data = (await res.json()) as { order?: Order; error?: string };
        if (!res.ok || !data.order) {
          setServerError(data.error ?? "Could not confirm payment");
          setPendingUpiOrder(null);
          return;
        }

        saveClientOrderSnapshot(data.order);
        if (outcome === "success") {
          clearCart();
        }
        const orderId = data.order.id;
        const suffix = data.order.passToken
          ? `?p=${encodeURIComponent(data.order.passToken)}`
          : "";
        setPendingUpiOrder(null);
        router.push(`/order-confirmation/${orderId}${suffix}`);
      } catch {
        setServerError("Network error while confirming UPI payment.");
        setPendingUpiOrder(null);
      } finally {
        setUpiBusy(false);
        setUpiVerifyingLabel(null);
      }
    },
    [clearCart, pendingUpiOrder, router, upiBusy, upiRef],
  );

  useEffect(() => {
    if (!pendingUpiOrder) return;

    const triggerReturnVerify = () => {
      if (launchedUpiAppRef.current && !upiBusy) {
        launchedUpiAppRef.current = false;
        setAutoVerifySeconds(1);
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        triggerReturnVerify();
      }
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("focus", triggerReturnVerify);
    window.addEventListener("pageshow", triggerReturnVerify);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("focus", triggerReturnVerify);
      window.removeEventListener("pageshow", triggerReturnVerify);
    };
  }, [pendingUpiOrder, upiBusy]);

  useEffect(() => {
    if (!pendingUpiOrder || upiBusy) return;
    const trimmedRef = upiRef.trim();
    if (!/^\d{12}$/.test(trimmedRef)) return;

    const timer = setTimeout(() => {
      void completeUpiPayment("success", true);
    }, 600);
    return () => clearTimeout(timer);
  }, [completeUpiPayment, pendingUpiOrder, upiBusy, upiRef]);

  useEffect(() => {
    if (!pendingUpiOrder || upiBusy) return;
    let active = true;
    const poll = setInterval(async () => {
      if (!active || document.visibilityState !== "visible") return;
      try {
        const suffix = pendingUpiOrder.passToken
          ? `?p=${encodeURIComponent(pendingUpiOrder.passToken)}`
          : "";
        const res = await fetch(`/api/orders/${pendingUpiOrder.id}${suffix}`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = (await res.json()) as { order?: Order };
        if (!active || !data.order) return;
        if (data.order.paymentStatus === "SUCCESS") {
          saveClientOrderSnapshot(data.order);
          clearCart();
          const nextSuffix = data.order.passToken
            ? `?p=${encodeURIComponent(data.order.passToken)}`
            : "";
          setPendingUpiOrder(null);
          router.push(`/order-confirmation/${data.order.id}${nextSuffix}`);
        }
      } catch {
        // Ignore transient network errors while polling
      }
    }, 2000);
    return () => {
      active = false;
      clearInterval(poll);
    };
  }, [clearCart, pendingUpiOrder, router, upiBusy]);

  useEffect(() => {
    if (!pendingUpiOrder || autoVerifySeconds === null || upiBusy) return;
    if (autoVerifySeconds <= 0) {
      const immediate = setTimeout(() => {
        void completeUpiPayment("success", true);
      }, 0);
      return () => clearTimeout(immediate);
    }
    const tick = setTimeout(() => {
      setAutoVerifySeconds((current) =>
        current !== null && current > 0 ? current - 1 : current,
      );
    }, 1000);
    return () => clearTimeout(tick);
  }, [autoVerifySeconds, completeUpiPayment, pendingUpiOrder, upiBusy]);

  if (!cartReady) {
    return (
      <p
        role="status"
        className="rounded-2xl border border-orange-100 bg-white px-6 py-16 text-center text-gray-600"
      >
        Loading your cart...
      </p>
    );
  }

  const soldOutLines = lines.filter((line) => !line.food.available);
  if (soldOutLines.length > 0) {
    return (
      <div className="rounded-2xl border border-amber-200 bg-amber-50 px-6 py-10 text-center">
        <h2 className="text-lg font-semibold text-amber-900">
          Some items are sold out
        </h2>
        <p className="mt-1 text-sm text-amber-900">
          Remove {soldOutLines.map((line) => line.food.name).join(", ")} from
          your cart to continue.
        </p>
        <Link
          href="/cart"
          className="mt-6 inline-block rounded-lg bg-orange-500 px-6 py-3 font-semibold text-white transition-colors hover:bg-orange-600"
        >
          Back to cart
        </Link>
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-dashed border-orange-200 bg-white px-6 py-16 text-center">
        <ShoppingBag size={44} className="text-orange-400" aria-hidden="true" />
        <h2 className="mt-4 text-lg font-semibold text-gray-900">
          Your cart is empty
        </h2>
        <p className="mt-1 max-w-sm text-sm text-gray-600">
          Add some food before you check out.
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

  return (
    <>
      <form
        onSubmit={handleSubmit}
        noValidate
        className="grid gap-8 lg:grid-cols-3"
      >
        <div className="space-y-4 lg:col-span-3">
          {user ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-900">
              <span className="inline-flex items-center gap-2 font-medium">
                <UserCheck size={16} className="text-green-700" aria-hidden="true" />
                Signed in as {user.fullName}
                {user.employeeId ? ` (${user.employeeId})` : ""}
              </span>
              <span className="text-xs text-green-700">
                Your order will appear in My Orders automatically.
              </span>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-orange-200 bg-orange-50 px-4 py-3 text-sm text-gray-800">
              <span>
                Checking out as guest. Want to pre-fill details &amp; link to an
                account?
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleDemoUserSignIn}
                  className="rounded-lg bg-orange-500 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-orange-600"
                >
                  Use Demo Customer (Aarav)
                </button>
                <Link
                  href="/login?next=/checkout"
                  className="rounded-lg border border-orange-300 bg-white px-3 py-1.5 text-xs font-semibold text-gray-700 transition-colors hover:bg-orange-100"
                >
                  Sign in
                </Link>
              </div>
            </div>
          )}

          <PenaltyNotice penalty={penalty} />
        </div>

        <div className="space-y-6 lg:col-span-2">
          <section className={cardClass}>
            <h2 className="text-lg font-semibold text-gray-900">Your details</h2>
            <div className="mt-4 space-y-5">
              <FormField
                id="fullName"
                label="Full name"
                autoComplete="name"
                value={effectiveValues.fullName}
                onChange={(value) => setField("fullName", value)}
                error={errors.fullName}
              />
              <FormField
                id="phone"
                label="Mobile number"
                type="tel"
                autoComplete="tel"
                placeholder="98765 43210"
                hint="Arsh Foods may call this number about your order."
                value={effectiveValues.phone}
                onChange={(value) => setField("phone", value)}
                error={errors.phone}
              />
              <FormField
                id="employeeId"
                label="Table / Member Code"
                optional
                autoComplete="off"
                value={effectiveValues.employeeId}
                onChange={(value) => setField("employeeId", value)}
                error={errors.employeeId}
              />
            </div>
          </section>

          <section className={cardClass}>
            <h2 className="text-lg font-semibold text-gray-900">Pickup time</h2>

            {now === null ? (
              <p className="mt-4 text-sm text-gray-500" role="status">
                Loading pickup times...
              </p>
            ) : (
              <div className="mt-4 grid gap-5 sm:grid-cols-2">
                <SelectField
                  id="pickupDate"
                  label="Pickup day"
                  placeholder="Choose a day"
                  options={dateOptions}
                  value={effectiveValues.pickupDate}
                  onChange={(value) => setField("pickupDate", value)}
                  error={errors.pickupDate}
                />
                <SelectField
                  id="pickupTime"
                  label="Pickup time"
                  placeholder={
                    effectiveValues.pickupDate && timeOptions.length === 0
                      ? "No times left on this day"
                      : "Choose a time"
                  }
                  options={timeOptions}
                  value={effectiveValues.pickupTime}
                  disabled={!effectiveValues.pickupDate || timeOptions.length === 0}
                  onChange={(value) => setField("pickupTime", value)}
                  error={errors.pickupTime}
                />
              </div>
            )}

            <p className="mt-3 text-sm text-gray-500">
              Pickup is available from {PICKUP_HOURS_TEXT}. Orders need at least{" "}
              {PICKUP_RULES.leadMinutes} minutes to prepare.
            </p>
          </section>

          <section className={cardClass}>
            <h2 className="text-lg font-semibold text-gray-900">
              Order notes{" "}
              <span className="text-sm font-normal text-gray-400">
                (optional)
              </span>
            </h2>
            <label htmlFor="notes" className="sr-only">
              Notes for the kitchen
            </label>
            <textarea
              id="notes"
              name="notes"
              rows={3}
              value={effectiveValues.notes}
              onChange={(event) => setField("notes", event.target.value)}
              placeholder="For example: less spicy, no onion"
              aria-invalid={errors.notes ? true : undefined}
              aria-describedby={errors.notes ? "notes-error" : undefined}
              className={`mt-4 w-full rounded-lg border bg-white px-3 py-2.5 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 ${
                errors.notes
                  ? "border-red-400 focus:border-red-500 focus:ring-red-100"
                  : "border-orange-200 focus:border-orange-500 focus:ring-orange-200"
              }`}
            />
            <div className="mt-1 flex justify-between gap-4 text-sm">
              {errors.notes ? (
                <p id="notes-error" role="alert" className="text-red-600">
                  {errors.notes}
                </p>
              ) : (
                <span />
              )}
              <span
                className={
                  effectiveValues.notes.length > NOTES_MAX_LENGTH
                    ? "text-red-600"
                    : "text-gray-400"
                }
              >
                {effectiveValues.notes.length}/{NOTES_MAX_LENGTH}
              </span>
            </div>
          </section>

          <section className={cardClass}>
            <h2 className="mb-4 text-lg font-semibold text-gray-900">
              Payment method
            </h2>
            <PaymentMethod
              value={effectiveValues.paymentMethod}
              onChange={(method) => setField("paymentMethod", method)}
            />
          </section>
        </div>

        <aside className="h-fit rounded-2xl border border-orange-100 bg-white p-6 shadow-sm lg:sticky lg:top-24">
          <OrderSummary lines={lines} />

          <button
            type="submit"
            disabled={penalty.blocked || submitting}
            className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-orange-500 px-6 py-3 font-semibold text-white transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-400 disabled:hover:bg-gray-200"
          >
            {submitting ? (
              "Placing order..."
            ) : effectiveValues.paymentMethod === "UPI" ? (
              <>
                <Lock size={16} aria-hidden="true" />
                Pay {formatPrice(total)} with UPI
              </>
            ) : (
              <>Place order (pay {formatPrice(total)} at counter)</>
            )}
          </button>

          {penalty.blocked && (
            <p role="status" className="mt-3 text-sm text-amber-800">
              Pay your unpaid penalty above to place a new order.
            </p>
          )}

          {hasErrors && (
            <p role="alert" className="mt-3 text-sm text-red-600">
              Please fix the highlighted fields.
            </p>
          )}

          {serverError && (
            <p
              role="alert"
              className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {serverError}
            </p>
          )}

          <p className="mt-3 text-center text-xs text-gray-500">
            {effectiveValues.paymentMethod === "UPI"
              ? "Your order is confirmed as soon as UPI payment succeeds."
              : "Your order is confirmed right away. Pay at the counter when you collect it."}
          </p>

          <Link
            href="/cart"
            className="mt-4 flex items-center justify-center gap-1 text-sm font-medium text-gray-600 hover:text-orange-600"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Edit cart
          </Link>
        </aside>
      </form>

      {/* Interactive UPI Gateway Sheet */}
      {pendingUpiOrder && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="upi-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-orange-100 bg-white p-6 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100 text-orange-600">
                  <Smartphone size={20} aria-hidden="true" />
                </span>
                <div>
                  <h2
                    id="upi-modal-title"
                    className="text-lg font-bold text-gray-900"
                  >
                    Arsh Foods UPI Checkout
                  </h2>
                  <p className="text-xs text-gray-500">
                    Order #{pendingUpiOrder.orderNumber}
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={upiBusy}
                onClick={() => void completeUpiPayment("fail")}
                aria-label="Cancel UPI payment"
                className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4">
              <UpiPaymentPanel
                amount={total}
                note={`Order-${pendingUpiOrder.orderNumber}`}
                utrValue={upiRef}
                onUtrChange={setUpiRef}
                onUpiAppOpened={() => {
                  launchedUpiAppRef.current = true;
                  setAutoVerifySeconds(6);
                }}
              />
            </div>

            {/^\d{12}$/.test(upiRef.trim()) && (
              <div
                role="status"
                className="mt-3 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2 text-xs font-medium text-emerald-900"
              >
                <Loader2
                  size={14}
                  className="shrink-0 animate-spin text-emerald-700"
                  aria-hidden="true"
                />
                <span>
                  12-digit UTR detected — verifying &amp; generating your bill...
                </span>
              </div>
            )}

            {autoVerifySeconds !== null && (
              <div
                role="status"
                className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900"
              >
                <div className="flex items-center gap-2 font-medium">
                  <Loader2
                    size={15}
                    className="shrink-0 animate-spin text-emerald-700"
                    aria-hidden="true"
                  />
                  <span>
                    Auto-verifying UPI payment &amp; generating bill in{" "}
                    <strong>{autoVerifySeconds}s</strong>...
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setAutoVerifySeconds(null)}
                  className="shrink-0 font-semibold text-emerald-800 underline hover:text-emerald-950"
                >
                  Pause
                </button>
              </div>
            )}

            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                disabled={upiBusy}
                onClick={() => void completeUpiPayment("success", true)}
                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-orange-500 px-5 py-3 font-semibold text-white transition-colors hover:bg-orange-600 disabled:opacity-60"
              >
                {upiBusy ? (
                  <Loader2 size={18} className="animate-spin" aria-hidden="true" />
                ) : (
                  <CheckCircle2 size={18} aria-hidden="true" />
                )}
                {upiVerifyingLabel ??
                  `I've Paid — Verify & Generate Bill (${formatPrice(total)})`}
              </button>
              {autoVerifySeconds === null && !upiBusy && (
                <button
                  type="button"
                  onClick={() => setAutoVerifySeconds(8)}
                  className="w-full rounded-lg border border-orange-200 bg-orange-50/70 px-4 py-2 text-xs font-semibold text-orange-800 transition-colors hover:bg-orange-100"
                >
                  Scanned QR? Auto-verify &amp; generate bill in 8s
                </button>
              )}
              <button
                type="button"
                disabled={upiBusy}
                onClick={() => void completeUpiPayment("fail")}
                className="w-full rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-medium text-gray-700 transition-colors hover:bg-gray-50 disabled:opacity-60"
              >
                Cancel / Payment Not Completed
              </button>
            </div>

            <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-gray-500">
              <ShieldCheck size={14} className="text-green-600" aria-hidden="true" />
              Direct UPI verification • Bill generates automatically
            </p>
          </div>
        </div>
      )}
    </>
  );
}

interface SelectFieldProps {
  id: string;
  label: string;
  placeholder: string;
  options: PickupOption[];
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
}

function SelectField({
  id,
  label,
  placeholder,
  options,
  value,
  onChange,
  error,
  disabled = false,
}: SelectFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="block text-sm font-medium text-gray-700">
        {label}
      </label>
      <select
        id={id}
        name={id}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : undefined}
        className={`mt-1 w-full rounded-lg border bg-white px-3 py-2.5 text-gray-900 focus:outline-none focus:ring-2 disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-400 ${
          error
            ? "border-red-400 focus:border-red-500 focus:ring-red-100"
            : "border-orange-200 focus:border-orange-500 focus:ring-orange-200"
        }`}
      >
        <option value="">{placeholder}</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1 text-sm text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}
