// Pickup time rules. Change these numbers to match kitchen operating hours.
// Times are "minutes since midnight": 8 * 60 = 8:00 AM, 22 * 60 = 10:00 PM.
export const PICKUP_RULES = {
  firstSlotMinutes: 8 * 60, // first pickup slot: 8:00 AM
  lastSlotMinutes: 22 * 60, // last pickup slot: 10:00 PM
  slotLengthMinutes: 15, // one slot every 15 minutes
  leadMinutes: 20, // an order needs at least this long to prepare
  daysAhead: 1, // 0 = today only, 1 = today and tomorrow
};

export interface PickupOption {
  value: string; // what we store, e.g. "2026-11-26" or "13:15"
  label: string; // what the user sees, e.g. "1:15 PM"
}

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

// 1:05 PM style text from "minutes since midnight".
function formatTime(minutes: number): string {
  const hours24 = Math.floor(minutes / 60);
  const mins = minutes % 60;
  const suffix = hours24 >= 12 ? "PM" : "AM";
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  return `${hours12}:${pad(mins)} ${suffix}`;
}

export const PICKUP_HOURS_TEXT = `${formatTime(PICKUP_RULES.firstSlotMinutes)} to ${formatTime(PICKUP_RULES.lastSlotMinutes)}`;

// "2026-11-26" built from the LOCAL date (toISOString would use UTC and can
// give the wrong day in India).
function toDateValue(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function slotToDate(dateValue: string, minutes: number): Date {
  const [year, month, day] = dateValue.split("-").map(Number);
  return new Date(year, month - 1, day, Math.floor(minutes / 60), minutes % 60);
}

// The days an employee can pick: today, tomorrow, ...
export function getPickupDates(now: Date): PickupOption[] {
  const dayFormat = new Intl.DateTimeFormat("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
  });

  const options: PickupOption[] = [];
  for (let offset = 0; offset <= PICKUP_RULES.daysAhead; offset++) {
    const date = new Date(now.getFullYear(), now.getMonth(), now.getDate() + offset);
    const prefix = offset === 0 ? "Today" : offset === 1 ? "Tomorrow" : "";
    const text = dayFormat.format(date);
    options.push({
      value: toDateValue(date),
      label: prefix ? `${prefix} (${text})` : text,
    });
  }
  return options;
}

// The time slots still available on a given day.
export function getPickupSlots(dateValue: string, now: Date): PickupOption[] {
  const earliest = now.getTime() + PICKUP_RULES.leadMinutes * 60 * 1000;
  const slots: PickupOption[] = [];

  for (
    let minutes = PICKUP_RULES.firstSlotMinutes;
    minutes <= PICKUP_RULES.lastSlotMinutes;
    minutes += PICKUP_RULES.slotLengthMinutes
  ) {
    // Keep a slot only if it is far enough in the future.
    if (slotToDate(dateValue, minutes).getTime() >= earliest) {
      slots.push({
        value: `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`,
        label: formatTime(minutes),
      });
    }
  }
  return slots;
}

// True only if this exact day + time is currently offered.
export function isPickupSlotAvailable(
  dateValue: string,
  timeValue: string,
  now: Date,
): boolean {
  const dayIsOffered = getPickupDates(now).some((d) => d.value === dateValue);
  if (!dayIsOffered) return false;
  return getPickupSlots(dateValue, now).some((s) => s.value === timeValue);
}