// Rules for the admin food and category forms.
// They run in the browser for quick feedback. In Phase 8 the server repeats
// them, because a browser can be tampered with.

export const FOOD_NAME_MIN = 2;
export const FOOD_NAME_MAX = 60;
export const FOOD_DESCRIPTION_MIN = 5;
export const FOOD_DESCRIPTION_MAX = 200;
export const FOOD_PRICE_MIN = 1;
export const FOOD_PRICE_MAX = 10000;

export const CATEGORY_NAME_MIN = 2;
export const CATEGORY_NAME_MAX = 30;

export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
export const IMAGE_MAX_BYTES = 2 * 1024 * 1024; // 2 MB
export const IMAGE_ACCEPT = IMAGE_TYPES.join(",");

export type FoodTextField = "name" | "description" | "price" | "categoryId";

export interface FoodFormValues {
  name: string;
  description: string;
  price: string; // typed text, checked below
  categoryId: string;
  popular: boolean;
  available: boolean;
}

export type FoodFormErrors = Partial<Record<FoodTextField, string>>;

export function validateFoodForm(values: FoodFormValues): FoodFormErrors {
  const errors: FoodFormErrors = {};

  const name = values.name.trim();
  if (name === "") {
    errors.name = "Enter the food name";
  } else if (name.length < FOOD_NAME_MIN || name.length > FOOD_NAME_MAX) {
    errors.name = `Name must be ${FOOD_NAME_MIN} to ${FOOD_NAME_MAX} characters`;
  }

  const description = values.description.trim();
  if (description === "") {
    errors.description = "Enter a short description";
  } else if (
    description.length < FOOD_DESCRIPTION_MIN ||
    description.length > FOOD_DESCRIPTION_MAX
  ) {
    errors.description = `Description must be ${FOOD_DESCRIPTION_MIN} to ${FOOD_DESCRIPTION_MAX} characters`;
  }

  const priceText = values.price.trim();
  if (priceText === "") {
    errors.price = "Enter the price";
  } else if (!/^\d+$/.test(priceText)) {
    errors.price = "Enter the price as a whole number of rupees, like 50";
  } else {
    const price = Number(priceText);
    if (price < FOOD_PRICE_MIN || price > FOOD_PRICE_MAX) {
      errors.price = `Price must be between ₹${FOOD_PRICE_MIN} and ₹${FOOD_PRICE_MAX}`;
    }
  }

  if (values.categoryId === "") {
    errors.categoryId = "Choose a category";
  }

  return errors;
}

export function checkCategoryName(raw: string): string | undefined {
  const name = raw.trim();
  if (name === "") return "Enter a category name";
  if (name.length < CATEGORY_NAME_MIN || name.length > CATEGORY_NAME_MAX) {
    return `Category name must be ${CATEGORY_NAME_MIN} to ${CATEGORY_NAME_MAX} characters`;
  }
  return undefined;
}

// Checks a chosen photo file. Returns a message, or undefined when it is fine.
export function validateImageFile(file: File): string | undefined {
  if (!IMAGE_TYPES.includes(file.type)) {
    return "Choose a JPG, PNG or WebP image";
  }
  if (file.size > IMAGE_MAX_BYTES) {
    return "That image is larger than 2 MB. Please shrink it first";
  }
  return undefined;
}