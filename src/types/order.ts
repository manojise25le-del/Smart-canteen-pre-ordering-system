// The seven order statuses (the order's journey).
export const ORDER_STATUSES = [
  "PLACED",
  "CONFIRMED",
  "PREPARING",
  "READY",
  "COMPLETED",
  "CANCELLED",
  "NO_SHOW",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

// The five payment statuses (the payment's journey).
export const PAYMENT_STATUSES = [
  "PENDING",
  "PROCESSING",
  "SUCCESS",
  "FAILED",
  "REFUNDED",
] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

// How the employee pays. UPI is online; COUNTER means pay at the canteen counter.
export const PAYMENT_METHODS = ["UPI", "COUNTER"] as const;
export type PaymentMethodType = (typeof PAYMENT_METHODS)[number];

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PLACED: "Placed",
  CONFIRMED: "Confirmed",
  PREPARING: "Preparing",
  READY: "Ready for pickup",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
  NO_SHOW: "No-show",
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: "Payment pending",
  PROCESSING: "Processing",
  SUCCESS: "Paid",
  FAILED: "Payment failed",
  REFUNDED: "Refunded",
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethodType, string> = {
  UPI: "UPI",
  COUNTER: "Pay at counter",
};

export interface OrderItem {
  id: string;
  foodId: string;
  name: string;
  unitPrice: number; // the price AT THE TIME OF PURCHASE
  quantity: number;
  imageUrl?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  userId?: string;
  customerName?: string;
  customerPhone?: string;
  customerEmployeeId?: string;
  items: OrderItem[];
  pickupDate: string; // "YYYY-MM-DD"
  pickupTime: string; // "HH:MM"
  notes: string;
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  paymentMethod: PaymentMethodType;
  paymentReferenceId?: string;
  placedAt: string; // "YYYY-MM-DDTHH:MM"
  paidAt?: string;
  passToken?: string;
}
