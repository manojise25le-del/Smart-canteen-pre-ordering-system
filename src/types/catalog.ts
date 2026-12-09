export interface Category {
  id: string;
  name: string;
  active: boolean; // false = hidden from the menu, kept for old orders
}

export interface CatalogFood {
  id: string;
  categoryId: string;
  name: string;
  description: string;
  price: number; // whole rupees
  emoji: string; // temporary stand-in until real photos
  imagePreview?: string; // a preview of a chosen photo. Not stored permanently yet
  available: boolean; // false = sold out today
  popular: boolean; // shown in "Popular food" on the home page
  active: boolean; // false = hidden from the menu
}

// What the food form sends when saving.
export interface FoodInput {
  name: string;
  description: string;
  price: number;
  categoryId: string;
  popular: boolean;
  available: boolean;
  imagePreview?: string;
}