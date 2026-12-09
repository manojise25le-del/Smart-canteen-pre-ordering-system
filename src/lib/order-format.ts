// "13:15" -> "1:15 PM"
export function formatTimeValue(value: string): string {
  const [hours24, minutes] = value.split(":").map(Number);
  const suffix = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${String(minutes).padStart(2, "0")} ${suffix}`;
}

// "2026-11-26" -> "Thu, 26 Nov 2026"
// We build the date from its parts (not from text) so no time zone shifts it.
export function formatDateValue(value: string): string {
  const [year, month, day] = value.split("-").map(Number);
  return new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date(year, month - 1, day));
}

// "2026-11-26T12:40" -> "26 Nov, 12:40 PM"
export function formatPlacedAt(value: string): string {
  const [datePart, timePart] = value.split("T");
  const [year, month, day] = datePart.split("-").map(Number);
  const dayText = new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
  }).format(new Date(year, month - 1, day));
  return `${dayText}, ${formatTimeValue(timePart)}`;
}