// A penalty is money owed for an order that was not collected.
export const PENALTY_STATUSES = ["UNPAID", "PAID", "WAIVED"] as const;
export type PenaltyStatus = (typeof PENALTY_STATUSES)[number];

export type PenaltyResolution = "COUNTER" | "UPI" | "WAIVED";

export interface Penalty {
  id: string;
  userId?: string;
  customerName?: string;
  orderId?: string;
  orderNumber: string;
  amount: number; // 100% of that order's value, in whole rupees
  status: PenaltyStatus;
  missedDate: string; // "YYYY-MM-DD"
  resolvedAt?: string; // "YYYY-MM-DDTHH:MM"
  resolvedHow?: PenaltyResolution;
}
