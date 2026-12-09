const rupeeFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

// formatPrice(50) -> "₹50"
export function formatPrice(amount: number): string {
  return rupeeFormatter.format(amount);
}