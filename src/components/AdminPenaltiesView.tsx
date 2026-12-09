"use client";

import { useState } from "react";
import { Ban, Banknote, Info } from "lucide-react";
import { useAdminOrders } from "@/components/AdminOrdersProvider";
import StatCard from "@/components/StatCard";
import { formatPrice } from "@/lib/format";
import { getPenaltyTotal } from "@/lib/mock-penalties";
import { formatDateValue, formatPlacedAt } from "@/lib/order-format";
import type {
  Penalty,
  PenaltyResolution,
  PenaltyStatus,
} from "@/types/penalty";

const statusLabels: Record<PenaltyStatus, string> = {
  UNPAID: "Unpaid",
  PAID: "Paid",
  WAIVED: "Waived",
};

const statusStyles: Record<PenaltyStatus, string> = {
  UNPAID: "bg-amber-100 text-amber-800",
  PAID: "bg-green-100 text-green-700",
  WAIVED: "bg-gray-100 text-gray-600",
};

const resolutionLabels: Record<PenaltyResolution, string> = {
  COUNTER: "Paid at counter",
  UPI: "Paid by UPI",
  WAIVED: "Waived by the canteen",
};

function plural(count: number, one: string, many: string): string {
  return `${count} ${count === 1 ? one : many}`;
}

export default function AdminPenaltiesView() {
  const { penalties } = useAdminOrders();

  const unpaid = penalties.filter((penalty) => penalty.status === "UNPAID");
  const paid = penalties.filter((penalty) => penalty.status === "PAID");
  const waived = penalties.filter((penalty) => penalty.status === "WAIVED");

  const settled = penalties
    .filter((penalty) => penalty.status !== "UNPAID")
    .sort((a, b) => (b.resolvedAt ?? "").localeCompare(a.resolvedAt ?? ""));

  return (
    <div>
      <section
        aria-label="Penalty summary"
        className="grid gap-4 sm:grid-cols-3"
      >
        <StatCard
          label="Unpaid penalties"
          value={formatPrice(getPenaltyTotal(unpaid))}
          hint={plural(unpaid.length, "penalty", "penalties")}
          Icon={Ban}
        />
        <StatCard
          label="Penalties paid"
          value={formatPrice(getPenaltyTotal(paid))}
          hint={plural(paid.length, "penalty", "penalties")}
          Icon={Banknote}
        />
        <StatCard
          label="Penalties waived"
          value={formatPrice(getPenaltyTotal(waived))}
          hint={plural(waived.length, "penalty", "penalties")}
          Icon={Info}
        />
      </section>

      <section
        aria-label="How penalties work"
        className="mt-6 rounded-2xl border border-blue-100 bg-blue-50 p-5 text-sm text-blue-900"
      >
        <h2 className="font-semibold">How penalties work</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>
            A penalty is created when an <strong>unpaid counter order</strong>{" "}
            is marked <strong>No-show</strong>. It equals 100% of the order
            value.
          </li>
          <li>
            Orders that are already paid (including all UPI orders) never create
            a penalty.
          </li>
          <li>
            Until all of a customer&apos;s penalties are settled, they cannot
            place a new order.
          </li>
          <li>
            Customers can settle penalties directly via UPI at checkout, or pay
            at the counter and have staff mark it paid here.
          </li>
        </ul>
      </section>

      <section aria-labelledby="unpaid-title" className="mt-10">
        <h2 id="unpaid-title" className="text-xl font-semibold text-gray-900">
          Unpaid penalties ({unpaid.length})
        </h2>

        {unpaid.length > 0 ? (
          <ul className="mt-4 space-y-4">
            {unpaid.map((penalty) => (
              <UnpaidCard key={penalty.id} penalty={penalty} />
            ))}
          </ul>
        ) : (
          <p className="mt-4 rounded-xl border border-dashed border-gray-300 bg-white px-4 py-8 text-center text-sm text-gray-600">
            No unpaid penalties.
          </p>
        )}
      </section>

      <h2 className="mt-10 text-xl font-semibold text-gray-900">
        History ({settled.length})
      </h2>
      <p className="mt-1 text-sm text-gray-600">
        Settled penalties are kept as a permanent audit trail.
      </p>

      {settled.length > 0 ? (
        <div className="mt-4 overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-sm">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <caption className="sr-only">Settled penalties</caption>
            <thead className="border-b border-gray-200 bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Order</th>
                <th scope="col" className="px-4 py-3 font-medium">Customer</th>
                <th scope="col" className="px-4 py-3 font-medium">Amount</th>
                <th scope="col" className="px-4 py-3 font-medium">Missed pickup day</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
                <th scope="col" className="px-4 py-3 font-medium">How settled</th>
                <th scope="col" className="px-4 py-3 font-medium">Settled on</th>
              </tr>
            </thead>
            <tbody>
              {settled.map((penalty) => (
                <tr
                  key={penalty.id}
                  className="border-b border-gray-100 last:border-0"
                >
                  <td className="px-4 py-3 font-semibold text-gray-900">
                    #{penalty.orderNumber}
                  </td>
                  <td className="px-4 py-3 text-gray-700">
                    {penalty.customerName ?? "Customer"}
                  </td>
                  <td className="px-4 py-3 font-medium text-gray-900">
                    {formatPrice(penalty.amount)}
                  </td>
                  <td className="px-4 py-3 text-gray-700">
                    {formatDateValue(penalty.missedDate)}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`inline-block rounded-full px-2.5 py-1 text-xs font-medium ${statusStyles[penalty.status]}`}
                    >
                      {statusLabels[penalty.status]}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-gray-700">
                    {penalty.resolvedHow
                      ? resolutionLabels[penalty.resolvedHow]
                      : "-"}
                  </td>
                  <td className="px-4 py-3 text-gray-700">
                    {penalty.resolvedAt
                      ? formatPlacedAt(penalty.resolvedAt)
                      : "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-4 rounded-xl border border-dashed border-gray-300 bg-white px-4 py-8 text-center text-sm text-gray-600">
          No settled penalties yet.
        </p>
      )}
    </div>
  );
}

function UnpaidCard({ penalty }: { penalty: Penalty }) {
  const { markPenaltyPaid, waivePenalty } = useAdminOrders();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handlePaid() {
    const sure = window.confirm(
      `Confirm that you received ${formatPrice(penalty.amount)} at the counter for the penalty on order #${penalty.orderNumber}?`,
    );
    if (!sure) return;
    setBusy(true);
    setError(null);
    try {
      const problem = await markPenaltyPaid(penalty.id);
      if (problem) setError(problem);
    } finally {
      setBusy(false);
    }
  }

  async function handleWaive() {
    const sure = window.confirm(
      `Waive the ${formatPrice(penalty.amount)} penalty on order #${penalty.orderNumber}? The customer will not have to pay it.`,
    );
    if (!sure) return;
    setBusy(true);
    setError(null);
    try {
      const problem = await waivePenalty(penalty.id);
      if (problem) setError(problem);
    } finally {
      setBusy(false);
    }
  }

  return (
    <li className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-bold text-gray-900">
            Order #{penalty.orderNumber} was not collected
            {penalty.customerName ? ` (${penalty.customerName})` : ""}
          </h3>
          <p className="text-sm text-gray-700">
            Pickup day: {formatDateValue(penalty.missedDate)}
          </p>
        </div>
        <p className="text-xl font-bold text-gray-900">
          {formatPrice(penalty.amount)}
        </p>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <button
          type="button"
          disabled={busy}
          onClick={() => void handlePaid()}
          className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-orange-600 disabled:opacity-60"
        >
          Mark paid (received at counter)
        </button>
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleWaive()}
          className="rounded-lg border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-100 disabled:opacity-60"
        >
          Waive penalty
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {error}
        </p>
      )}
    </li>
  );
}
