import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS } from "@/types/order";
import type { OrderStatus, PaymentStatus } from "@/types/order";

const orderStyles: Record<OrderStatus, string> = {
  PLACED: "bg-blue-100 text-blue-700",
  CONFIRMED: "bg-indigo-100 text-indigo-700",
  PREPARING: "bg-amber-100 text-amber-800",
  READY: "bg-green-100 text-green-700",
  COMPLETED: "bg-gray-100 text-gray-600",
  CANCELLED: "bg-red-100 text-red-700",
  NO_SHOW: "bg-orange-100 text-orange-800",
};

const paymentStyles: Record<PaymentStatus, string> = {
  PENDING: "bg-amber-100 text-amber-800",
  PROCESSING: "bg-blue-100 text-blue-700",
  SUCCESS: "bg-green-100 text-green-700",
  FAILED: "bg-red-100 text-red-700",
  REFUNDED: "bg-purple-100 text-purple-700",
};

const baseStyle = "inline-block rounded-full px-2.5 py-1 text-xs font-medium";

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <span className={`${baseStyle} ${orderStyles[status]}`}>
      {ORDER_STATUS_LABELS[status]}
    </span>
  );
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return (
    <span className={`${baseStyle} ${paymentStyles[status]}`}>
      {PAYMENT_STATUS_LABELS[status]}
    </span>
  );
}