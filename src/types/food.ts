// Initial menu categories; admins can add or rename categories dynamically.
export const FOOD_CATEGORIES = [
  "Breakfast",
  "Lunch",
  "Snacks",
  "Beverages",
  "Shakes",
  "Fast Food",
  "Combos",
] as const;

export type FoodCategory = string;

export interface FoodItem {
  id: string;
  name: string;
  description: string;
  price: number; // whole rupees
  category: FoodCategory;
  emoji: string;
  imagePreview?: string;
  available: boolean;
  popular: boolean;
}
