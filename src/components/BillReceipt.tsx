"use client";

import { CheckCircle2, Download, Printer, Receipt, UtensilsCrossed } from "lucide-react";
import OrderPickupQr from "@/components/OrderPickupQr";
import { formatPrice } from "@/lib/format";
import { getOrderTotal } from "@/lib/mock-orders";
import {
  formatDateValue,
  formatPlacedAt,
  formatTimeValue,
} from "@/lib/order-format";
import { UPI_MERCHANT } from "@/lib/upi";
import type { Order } from "@/types/order";

function buildReceiptText(order: Order): string {
  const total = getOrderTotal(order);
  const billNo = `INV-${order.orderNumber}`;
  const divider = "----------------------------------------";
  const lines = [
    "               ARSH FOODS               ",
    "     Pre-Order Canteen & Quick Pickup    ",
    divider,
    `Bill No   : ${billNo}`,
    `Order No  : #${order.orderNumber}`,
    `Date/Time : ${formatPlacedAt(order.paidAt ?? order.placedAt)}`,
    `Pickup    : ${formatDateValue(order.pickupDate)}, ${formatTimeValue(order.pickupTime)}`,
    `Customer  : ${order.customerName ?? "Guest Customer"}`,
    order.customerPhone ? `Phone     : ${order.customerPhone}` : "",
    order.customerEmployeeId ? `Code/Tbl  : ${order.customerEmployeeId}` : "",
    divider,
    "ITEM                       QTY     TOTAL",
    divider,
    ...order.items.map((item) => {
      const label = item.name.slice(0, 24).padEnd(25, " ");
      const qty = String(item.quantity).padStart(3, " ");
      const amt = `Rs.${item.unitPrice * item.quantity}`.padStart(10, " ");
      return `${label}${qty}${amt}`;
    }),
    divider,
    `Subtotal  :${formatPrice(total).padStart(29, " ")}`,
    `Taxes/Pkg :${"Included (Rs.0)".padStart(29, " ")}`,
    `GRAND TOTAL:${formatPrice(total).padStart(28, " ")}`,
    divider,
    `Method    : ${order.paymentMethod === "UPI" ? `UPI (${UPI_MERCHANT.upiId})` : "Pay at Counter"}`,
    `Status    : ${order.paymentStatus}`,
    order.paymentReferenceId ? `UPI Ref   : ${order.paymentReferenceId}` : "",
    order.notes ? `Notes     : ${order.notes}` : "",
    divider,
    "  Thank you for ordering with Arsh Foods! ",
  ].filter(Boolean);

  return lines.join("\n");
}

function getPaymentStamp(order: Order): {
  label: string;
  badgeClass: string;
} {
  if (order.paymentStatus === "SUCCESS") {
    return {
      label: "PAID",
      badgeClass: "border-emerald-600 bg-emerald-50 text-emerald-700",
    };
  }
  if (order.paymentStatus === "REFUNDED") {
    return {
      label: "REFUNDED",
      badgeClass: "border-purple-600 bg-purple-50 text-purple-700",
    };
  }
  if (order.paymentStatus === "FAILED") {
    return {
      label: "FAILED",
      badgeClass: "border-red-600 bg-red-50 text-red-700",
    };
  }
  if (order.paymentMethod === "COUNTER") {
    return {
      label: "PAY AT COUNTER",
      badgeClass: "border-amber-600 bg-amber-50 text-amber-800",
    };
  }
  return {
    label: "PENDING VERIFICATION",
    badgeClass: "border-blue-600 bg-blue-50 text-blue-800",
  };
}

export default function BillReceipt({ order }: { order: Order }) {
  const total = getOrderTotal(order);
  const billNo = `INV-${order.orderNumber}`;
  const stamp = getPaymentStamp(order);

  function handlePrint() {
    window.print();
  }

  function handleDownload() {
    const content = buildReceiptText(order);
    const blob = new Blob([content], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Arsh-Foods-Bill-${order.orderNumber}.txt`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  return (
    <section
      aria-labelledby={`bill-heading-${order.id}`}
      className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm print:border-gray-300 print:shadow-none"
    >
      {/* Screen-only action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-orange-100 bg-orange-50/60 px-6 py-4 print:hidden">
        <div className="flex items-center gap-2 text-sm font-semibold text-gray-900">
          <Receipt size={18} className="text-orange-600" aria-hidden="true" />
          <span>Generated Bill / Invoice #{billNo}</span>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 rounded-lg bg-orange-500 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-orange-600"
          >
            <Printer size={14} aria-hidden="true" />
            Print / Save PDF Bill
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 rounded-lg border border-orange-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 transition-colors hover:bg-orange-50"
          >
            <Download size={14} aria-hidden="true" />
            Download (.txt)
          </button>
        </div>
      </div>

      {/* Printable Invoice Body */}
      <div className="p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-gray-200 pb-6">
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-orange-500 text-white print:border print:border-gray-900 print:bg-white print:text-gray-900">
              <UtensilsCrossed size={22} aria-hidden="true" />
            </span>
            <div>
              <h2
                id={`bill-heading-${order.id}`}
                className="text-xl font-bold tracking-tight text-gray-900"
              >
                Arsh Foods
              </h2>
              <p className="text-xs text-gray-500">
                Fresh Meals &amp; Shakes • Counter Pre-Order Invoice
              </p>
            </div>
          </div>

          <div className="text-left sm:text-right">
            <span
              className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-bold tracking-wider ${stamp.badgeClass}`}
            >
              {order.paymentStatus === "SUCCESS" && (
                <CheckCircle2 size={13} aria-hidden="true" />
              )}
              {stamp.label}
            </span>
            <p className="mt-2 font-mono text-xs text-gray-600">
              Bill No: <span className="font-semibold text-gray-900">{billNo}</span>
            </p>
          </div>
        </div>

        <dl className="mt-5 grid gap-4 border-b border-gray-200 pb-5 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-xs uppercase tracking-wide text-gray-400">
              Billed To
            </dt>
            <dd className="mt-1 font-semibold text-gray-900">
              {order.customerName ?? "Walk-in Customer"}
            </dd>
            {(order.customerPhone || order.customerEmployeeId) && (
              <dd className="text-xs text-gray-600">
                {[order.customerPhone, order.customerEmployeeId]
                  .filter(Boolean)
                  .join(" • ")}
              </dd>
            )}
          </div>

          <div className="sm:text-right">
            <dt className="text-xs uppercase tracking-wide text-gray-400">
              Order &amp; Pickup Details
            </dt>
            <dd className="mt-1 font-semibold text-gray-900">
              Order #{order.orderNumber}
            </dd>
            <dd className="text-xs text-gray-600">
              Issued {formatPlacedAt(order.paidAt ?? order.placedAt)}
            </dd>
            <dd className="text-xs text-gray-600">
              Pickup: {formatDateValue(order.pickupDate)},{" "}
              {formatTimeValue(order.pickupTime)}
            </dd>
          </div>
        </dl>

        {/* Itemized Table */}
        <div className="mt-5 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-gray-200 text-xs uppercase tracking-wide text-gray-500">
                <th scope="col" className="pb-2.5 pr-3 font-medium">#</th>
                <th scope="col" className="pb-2.5 pr-3 font-medium">Item</th>
                <th scope="col" className="pb-2.5 px-3 text-right font-medium">
                  Qty
                </th>
                <th scope="col" className="pb-2.5 px-3 text-right font-medium">
                  Rate
                </th>
                <th scope="col" className="pb-2.5 pl-3 text-right font-medium">
                  Amount
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {order.items.map((item, idx) => (
                <tr key={item.id}>
                  <td className="py-2.5 pr-3 text-xs text-gray-500">{idx + 1}</td>
                  <td className="py-2.5 pr-3 font-medium text-gray-900">
                    {item.name}
                  </td>
                  <td className="py-2.5 px-3 text-right text-gray-700">
                    {item.quantity}
                  </td>
                  <td className="py-2.5 px-3 text-right text-gray-700">
                    {formatPrice(item.unitPrice)}
                  </td>
                  <td className="py-2.5 pl-3 text-right font-semibold text-gray-900">
                    {formatPrice(item.unitPrice * item.quantity)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Summary & Payment Reference */}
        <div className="mt-5 grid gap-6 border-t border-gray-200 pt-5 sm:grid-cols-2 sm:items-center">
          <div className="space-y-1.5 text-xs text-gray-600">
            <p>
              <span className="font-semibold text-gray-800">Payment Mode:</span>{" "}
              {order.paymentMethod === "UPI"
                ? `UPI (${UPI_MERCHANT.name} • ${UPI_MERCHANT.upiId})`
                : "Pay at Counter"}
            </p>
            {order.paymentReferenceId && (
              <p>
                <span className="font-semibold text-gray-800">
                  UPI Ref / UTR:
                </span>{" "}
                <span className="font-mono text-gray-900">
                  {order.paymentReferenceId}
                </span>
              </p>
            )}
            {order.notes.trim() !== "" && (
              <p>
                <span className="font-semibold text-gray-800">Notes:</span>{" "}
                {order.notes}
              </p>
            )}
          </div>

          <div className="space-y-1.5 rounded-xl bg-gray-50 p-4 text-sm print:border print:border-gray-200 print:bg-white">
            <div className="flex justify-between text-gray-600">
              <span>Item subtotal</span>
              <span>{formatPrice(total)}</span>
            </div>
            <div className="flex justify-between text-gray-600">
              <span>Taxes &amp; packaging</span>
              <span>Included ({formatPrice(0)})</span>
            </div>
            <div className="flex justify-between border-t border-gray-200 pt-2 text-base font-bold text-gray-900">
              <span>Total {order.paymentStatus === "SUCCESS" ? "Paid" : "Payable"}</span>
              <span>{formatPrice(total)}</span>
            </div>
          </div>
        </div>

        {/* Counter Pickup Pass QR inside bill */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-orange-200 bg-orange-50/40 p-4 print:border-gray-300 print:bg-white">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-orange-700 print:text-gray-700">
              Counter Pickup Pass
            </p>
            <p className="mt-0.5 text-lg font-bold text-gray-900">
              Order #{order.orderNumber}
            </p>
            <p className="mt-0.5 text-xs text-gray-600">
              Show Bill #{billNo} or scan this pass QR at the Arsh Foods
              counter when collecting your order.
            </p>
          </div>
          <OrderPickupQr
            orderId={order.id}
            orderNumber={order.orderNumber}
            passToken={order.passToken}
          />
        </div>

        <p className="mt-5 border-t border-dashed border-gray-200 pt-4 text-center text-xs text-gray-500">
          Thank you for ordering from Arsh Foods! This is a computer-generated
          receipt.
        </p>
      </div>
    </section>
  );
}
