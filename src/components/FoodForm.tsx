"use client";

import { useState } from "react";
import type { ChangeEvent, FormEvent } from "react";
import { Upload, X } from "lucide-react";
import FormField from "@/components/FormField";
import {
  FOOD_DESCRIPTION_MAX,
  IMAGE_ACCEPT,
  validateFoodForm,
  validateImageFile,
} from "@/lib/validations/catalog";
import type {
  FoodFormErrors,
  FoodFormValues,
  FoodTextField,
} from "@/lib/validations/catalog";
import type { CatalogFood, Category, FoodInput } from "@/types/catalog";

interface FoodFormProps {
  food: CatalogFood | null;
  categories: Category[];
  onSave: (input: FoodInput) => Promise<string | undefined> | string | undefined;
  onCancel: () => void;
}

const inputClass =
  "mt-1 w-full rounded-lg border bg-white px-3 py-2.5 text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2";
const okBorder =
  "border-orange-200 focus:border-orange-500 focus:ring-orange-200";
const errorBorder = "border-red-400 focus:border-red-500 focus:ring-red-100";

export default function FoodForm({
  food,
  categories,
  onSave,
  onCancel,
}: FoodFormProps) {
  const [values, setValues] = useState<FoodFormValues>({
    name: food?.name ?? "",
    description: food?.description ?? "",
    price: food ? String(food.price) : "",
    categoryId: food?.categoryId ?? "",
    popular: food?.popular ?? false,
    available: food?.available ?? true,
  });
  const [errors, setErrors] = useState<FoodFormErrors>({});
  const [imagePreview, setImagePreview] = useState<string | undefined>(
    food?.imagePreview,
  );
  const [imageError, setImageError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function setText(name: FoodTextField, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
    setErrors((current) => {
      const next = { ...current };
      delete next[name];
      return next;
    });
    setFormError(null);
  }

  function handleImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const problem = validateImageFile(file);
    if (problem) {
      setImageError(problem);
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setImagePreview(reader.result);
        setImageError(null);
      }
    };
    reader.onerror = () => {
      setImageError("Could not read that file. Try another image.");
    };
    reader.readAsDataURL(file);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const found = validateFoodForm(values);
    setErrors(found);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    setFormError(null);
    try {
      const problem = await onSave({
        name: values.name.trim(),
        description: values.description.trim(),
        price: Number(values.price.trim()),
        categoryId: values.categoryId,
        popular: values.popular,
        available: values.available,
        imagePreview,
      });
      setFormError(problem ?? null);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      noValidate
      className="rounded-2xl border border-orange-300 bg-white p-5 shadow-sm"
    >
      <h2 className="text-lg font-semibold text-gray-900">
        {food ? `Edit ${food.name}` : "Add food"}
      </h2>

      <div className="mt-4 grid gap-5 sm:grid-cols-2">
        <FormField
          id="food-name"
          label="Food name"
          placeholder="For example: Paneer Roll"
          value={values.name}
          onChange={(value) => setText("name", value)}
          error={errors.name}
        />
        <FormField
          id="food-price"
          label="Price (₹)"
          placeholder="50"
          hint="Whole rupees only."
          value={values.price}
          onChange={(value) => setText("price", value)}
          error={errors.price}
        />

        <div>
          <label
            htmlFor="food-category"
            className="block text-sm font-medium text-gray-700"
          >
            Category
          </label>
          <select
            id="food-category"
            name="food-category"
            value={values.categoryId}
            onChange={(event) => setText("categoryId", event.target.value)}
            aria-invalid={errors.categoryId ? true : undefined}
            aria-describedby={errors.categoryId ? "food-category-error" : undefined}
            className={`${inputClass} ${errors.categoryId ? errorBorder : okBorder}`}
          >
            <option value="">Choose a category</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          {errors.categoryId && (
            <p
              id="food-category-error"
              role="alert"
              className="mt-1 text-sm text-red-600"
            >
              {errors.categoryId}
            </p>
          )}
        </div>

        <fieldset className="sm:pt-6">
          <legend className="sr-only">Options</legend>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={values.available}
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  available: event.target.checked,
                }))
              }
              className="h-4 w-4 accent-orange-500"
            />
            Available today (untick if sold out)
          </label>
          <label className="mt-2 flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={values.popular}
              onChange={(event) =>
                setValues((current) => ({
                  ...current,
                  popular: event.target.checked,
                }))
              }
              className="h-4 w-4 accent-orange-500"
            />
            Show in &quot;Popular food&quot; on the home page
          </label>
        </fieldset>
      </div>

      <div className="mt-5">
        <label
          htmlFor="food-description"
          className="block text-sm font-medium text-gray-700"
        >
          Description
        </label>
        <textarea
          id="food-description"
          name="food-description"
          rows={3}
          value={values.description}
          onChange={(event) => setText("description", event.target.value)}
          placeholder="A short line about the dish"
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={
            errors.description ? "food-description-error" : undefined
          }
          className={`${inputClass} ${errors.description ? errorBorder : okBorder}`}
        />
        <div className="mt-1 flex justify-between gap-4 text-sm">
          {errors.description ? (
            <p
              id="food-description-error"
              role="alert"
              className="text-red-600"
            >
              {errors.description}
            </p>
          ) : (
            <span />
          )}
          <span
            className={
              values.description.length > FOOD_DESCRIPTION_MAX
                ? "text-red-600"
                : "text-gray-400"
            }
          >
            {values.description.length}/{FOOD_DESCRIPTION_MAX}
          </span>
        </div>
      </div>

      <div className="mt-5">
        <p className="text-sm font-medium text-gray-700">
          Photo <span className="font-normal text-gray-400">(optional)</span>
        </p>

        <div className="mt-2 flex flex-wrap items-center gap-4">
          <div className="flex h-24 w-32 items-center justify-center overflow-hidden rounded-xl bg-orange-100 text-sm text-gray-600">
            {imagePreview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={imagePreview}
                alt="Preview of the chosen photo"
                className="h-full w-full object-cover"
              />
            ) : (
              <span>{food?.emoji ?? "🍽️"} No photo</span>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <input
              id="food-image"
              type="file"
              accept={IMAGE_ACCEPT}
              onChange={handleImage}
              className="peer sr-only"
            />
            <label
              htmlFor="food-image"
              className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-orange-300 bg-white px-3 py-2 text-sm font-semibold text-orange-700 transition-colors hover:bg-orange-50 peer-focus-visible:ring-2 peer-focus-visible:ring-orange-300"
            >
              <Upload size={16} aria-hidden="true" />
              {imagePreview ? "Change photo" : "Choose photo"}
            </label>

            {imagePreview && (
              <button
                type="button"
                onClick={() => {
                  setImagePreview(undefined);
                  setImageError(null);
                }}
                className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-100"
              >
                <X size={16} aria-hidden="true" />
                Remove photo
              </button>
            )}
          </div>
        </div>

        {imageError && (
          <p role="alert" className="mt-2 text-sm text-red-600">
            {imageError}
          </p>
        )}
        <p className="mt-2 text-xs text-gray-500">
          JPG, PNG or WebP, up to 2 MB. Saved photos appear across the live
          menu, cart, and food orders.
        </p>
      </div>

      {formError && (
        <p role="alert" className="mt-4 text-sm text-red-600">
          {formError}
        </p>
      )}

      <div className="mt-6 flex flex-wrap gap-2">
        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-orange-500 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-orange-600 disabled:opacity-60"
        >
          {saving ? "Saving..." : food ? "Save changes" : "Add food"}
        </button>
        <button
          type="button"
          disabled={saving}
          onClick={onCancel}
          className="rounded-lg border border-gray-300 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-100 disabled:opacity-60"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
