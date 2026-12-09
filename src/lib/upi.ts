export const UPI_MERCHANT = {
  name: process.env.NEXT_PUBLIC_UPI_NAME || "Manoj BG",
  upiId: process.env.NEXT_PUBLIC_UPI_ID || "bgmanoj9-2@okicici",
  initials: "M",
} as const;

export function buildUpiPaymentUri({
  amount,
  note,
}: {
  amount: number;
  note: string;
}): string {
  const formattedAmount = Math.max(1, amount).toFixed(2);
  const params = new URLSearchParams({
    pa: UPI_MERCHANT.upiId,
    pn: UPI_MERCHANT.name,
    am: formattedAmount,
    cu: "INR",
    tn: note,
  });
  return `upi://pay?${params.toString()}`;
}

export function sanitizeUpiReference(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const cleaned = raw.trim().replace(/[^A-Za-z0-9_-]/g, "").slice(0, 36);
  return cleaned.length >= 4 ? cleaned : undefined;
}
