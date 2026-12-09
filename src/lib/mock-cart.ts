import { getFoodById } from "@/lib/mock-data";
import type { FoodItem } from "@/types/food";

// The cart remembers only the food id and the quantity. Never the price.
export interface CartEntry {
  foodId: string;
  quantity: number;
}

// One display line: the real food item plus how many.
export interface CartLine {
  food: FoodItem;
  quantity: number;
}

// Sample items for now. Phase 2 replaces these with the real cart.
export const sampleCart: CartEntry[] = [
  { foodId: "food-001", quantity: 1 }, // Masala Dosa
  { foodId: "food-009", quantity: 2 }, // Masala Chai
  { foodId: "food-007", quantity: 3 }, // Samosa
];

// Looks up each food by id. An id that matches no food is dropped.
export function resolveCartLines(entries: CartEntry[]): CartLine[] {
  return entries.flatMap((entry) => {
    const food = getFoodById(entry.foodId);
    return food ? [{ food, quantity: entry.quantity }] : [];
  });
}

export function getCartTotals(lines: CartLine[]) {
  const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
  const subtotal = lines.reduce(
    (sum, line) => sum + line.food.price * line.quantity,
    0,
  );
  const total = subtotal; // no extra charges yet
  return { itemCount, subtotal, total };
}