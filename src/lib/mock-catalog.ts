import { foodItems } from "@/lib/mock-data";
import { FOOD_CATEGORIES } from "@/types/food";
import type { CatalogFood, Category } from "@/types/catalog";

// The starting categories, built from the sample menu: cat-1 ... cat-6.
export function getInitialCategories(): Category[] {
  return FOOD_CATEGORIES.map((name, index) => ({
    id: `cat-${index + 1}`,
    name,
    active: true,
  }));
}

// The starting foods, built from the sample menu.
export function getInitialFoods(categories: Category[]): CatalogFood[] {
  return foodItems.flatMap((item) => {
    const category = categories.find((entry) => entry.name === item.category);
    if (!category) return [];

    return [
      {
        id: item.id,
        categoryId: category.id,
        name: item.name,
        description: item.description,
        price: item.price,
        emoji: item.emoji,
        imagePreview: item.imagePreview,
        available: item.available,
        popular: item.popular,
        active: true,
      },
    ];
  });
}
