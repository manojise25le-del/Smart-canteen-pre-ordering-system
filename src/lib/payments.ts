import { getOrderTotal } from "@/lib/mock-orders";
import type { Order, PaymentMethodType, PaymentStatus } from "@/types/order";

export interface Payment {
  id: string;
  orderId: string;
  orderNumber: string;
  customerName?: string;
  amount: number;
  method: PaymentMethodType;
  status: PaymentStatus;
  gateway: string;
  referenceId: string | null;
  dateTime: string | null;
}

export function getPaymentFromOrder(order: Order): Payment {
  const isUpi = order.paymentMethod === "UPI";
  const moneyMoved =
    order.paymentStatus === "SUCCESS" || order.paymentStatus === "REFUNDED";

  let dateTime: string | null = null;
  if (moneyMoved) {
    dateTime = order.paidAt ?? order.placedAt;
  } else if (
    order.paymentStatus === "FAILED" ||
    order.paymentStatus === "PROCESSING"
  ) {
    dateTime = order.placedAt;
  }

  return {
    id: `pay-${order.id}`,
    orderId: order.id,
    orderNumber: order.orderNumber,
    customerName: order.customerName,
    amount: getOrderTotal(order),
    method: order.paymentMethod,
    status: order.paymentStatus,
    gateway: isUpi ? "UPI Gateway" : "Counter",
    referenceId:
      order.paymentReferenceId ??
      (isUpi && moneyMoved ? `UPI-${order.orderNumber}` : null),
    dateTime,
  };
}

export function getPayments(orders: Order[]): Payment[] {
  return orders.map(getPaymentFromOrder);
}
