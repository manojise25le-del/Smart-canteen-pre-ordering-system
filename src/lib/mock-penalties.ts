import type { Penalty } from "@/types/penalty";

// Sample UNPAID penalties. The employee checkout demo uses these.
export const samplePenalties: Penalty[] = [
  {
    id: "pen-001",
    orderNumber: "A097",
    amount: 45,
    status: "UNPAID",
    missedDate: "2026-11-24",
  },
  {
    id: "pen-002",
    orderNumber: "A099",
    amount: 85,
    status: "UNPAID",
    missedDate: "2026-11-25",
  },
];

// Sample SETTLED penalties for the admin history.
// Kept separate on purpose: the checkout demo expects its list to hold
// unpaid penalties only.
export const sampleResolvedPenalties: Penalty[] = [
  {
    id: "pen-094",
    orderNumber: "A094",
    amount: 60,
    status: "PAID",
    missedDate: "2026-11-23",
    resolvedAt: "2026-11-25T13:10",
    resolvedHow: "COUNTER",
  },
  {
    id: "pen-095",
    orderNumber: "A095",
    amount: 40,
    status: "WAIVED",
    missedDate: "2026-11-23",
    resolvedAt: "2026-11-25T15:30",
    resolvedHow: "WAIVED",
  },
];

// Adds up the amounts, so several missed orders become one total.
export function getPenaltyTotal(penalties: Penalty[]): number {
  return penalties.reduce((sum, penalty) => sum + penalty.amount, 0);
}