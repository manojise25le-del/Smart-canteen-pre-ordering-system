import { Ban, Check } from "lucide-react";
import type { OrderStatus } from "@/types/order";

const steps: { status: OrderStatus; title: string; text: string }[] = [
  { status: "PLACED", title: "Order placed", text: "We have received your order." },
  { status: "CONFIRMED", title: "Order confirmed", text: "Payment received and Arsh Foods has accepted your order." },
  { status: "PREPARING", title: "Preparing", text: "Your food is being prepared." },
  { status: "READY", title: "Ready for pickup", text: "Collect your order at the Arsh Foods counter." },
  { status: "COMPLETED", title: "Completed", text: "Order collected. Enjoy your meal!" },
];

type StepState = "done" | "current" | "upcoming";

const circleStyles: Record<StepState, string> = {
  done: "bg-orange-500 text-white",
  current: "border-2 border-orange-500 bg-white",
  upcoming: "border-2 border-orange-200 bg-white",
};

export default function OrderTracker({ status }: { status: OrderStatus }) {
    // A no-show order was never collected, so it also gets its own message.
  if (status === "NO_SHOW") {
    return (
      <div
        role="status"
        className="flex items-start gap-3 rounded-xl bg-orange-50 p-4 text-orange-900"
      >
        <Ban size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
        <div>
          <p className="font-semibold">This order was not collected</p>
          <p className="text-sm">
            If it was not paid, a penalty equal to the order value must be paid
            before the next order.
          </p>
        </div>
      </div>
    );
  }
  // A cancelled order is not on the normal path, so it gets its own message.
  if (status === "CANCELLED") {
    return (
      <div
        role="status"
        className="flex items-start gap-3 rounded-xl bg-red-50 p-4 text-red-800"
      >
        <Ban size={20} className="mt-0.5 shrink-0" aria-hidden="true" />
        <div>
          <p className="font-semibold">This order was cancelled</p>
          <p className="text-sm">It will not be prepared.</p>
        </div>
      </div>
    );
  }

  const currentIndex = steps.findIndex((step) => step.status === status);
  const isFinished = status === "COMPLETED";

  return (
    <ol aria-label="Order progress">
      {steps.map((step, index) => {
        const state: StepState =
          index < currentIndex
            ? "done"
            : index === currentIndex
              ? "current"
              : "upcoming";
        const isLast = index === steps.length - 1;
        const isFinalStep = state === "current" && isFinished;

        return (
          <li
            key={step.status}
            aria-current={state === "current" ? "step" : undefined}
            className="relative flex gap-4 pb-8 last:pb-0"
          >
            {/* The line down to the next step */}
            {!isLast && (
              <span
                aria-hidden="true"
                className={`absolute bottom-0 left-4 top-8 w-0.5 -translate-x-1/2 ${
                  state === "done" ? "bg-orange-500" : "bg-orange-100"
                }`}
              />
            )}

            {/* The circle */}
            <span
              className={`relative flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                isFinalStep ? "bg-green-500 text-white" : circleStyles[state]
              }`}
            >
              {state === "done" || isFinalStep ? (
                <Check size={16} aria-hidden="true" />
              ) : state === "current" ? (
                <span className="h-2.5 w-2.5 rounded-full bg-orange-500" />
              ) : null}
            </span>

            {/* The text */}
            <div>
              <p
                className={`font-semibold ${
                  state === "upcoming" ? "text-gray-400" : "text-gray-900"
                }`}
              >
                {step.title}
                {state === "current" && !isFinished && (
                  <span className="ml-2 rounded-full bg-orange-100 px-2 py-0.5 text-xs font-medium text-orange-700">
                    Now
                  </span>
                )}
              </p>
              <p
                className={`text-sm ${
                  state === "upcoming" ? "text-gray-400" : "text-gray-600"
                }`}
              >
                {step.text}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}