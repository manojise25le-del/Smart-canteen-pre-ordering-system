"use client";

import { useState } from "react";
import { Plus, Search } from "lucide-react";
import { useAdminCatalog } from "@/components/AdminCatalogProvider";
import FoodForm from "@/components/FoodForm";
import { formatPrice } from "@/lib/format";
import type { CatalogFood } from "@/types/catalog";

type Editor = null | { mode: "add" } | { mode: "edit"; id: string };
type StatusFilter = "ALL" | "AVAILABLE" | "SOLD_OUT" | "INACTIVE";

const statusChips: { value: StatusFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "AVAILABLE", label: "Available" },
  { value: "SOLD_OUT", label: "Sold out" },
  { value: "INACTIVE", label: "Inactive" },
];

function matchesStatus(food: CatalogFood, filter: StatusFilter): boolean {
  switch (filter) {
    case "ALL":
      return true;
    case "AVAILABLE":
      return food.active && food.available;
    case "SOLD_OUT":
      return food.active && !food.available;
    case "INACTIVE":
      return !food.active;
  }
}

const smallButton =
  "rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-semibold text-gray-700 transition-colors hover:bg-gray-100 disabled:opacity-60";

export default function AdminFoodView() {
  const { categories, foods, addFood, updateFood } = useAdminCatalog();

  const [editor, setEditor] = useState<Editor>(null);
  const [query, setQuery] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("ALL");

  const activeCategories = categories.filter((category) => category.active);
  const isAdding = editor?.mode === "add";

  function categoryName(id: string): string {
    return categories.find((category) => category.id === id)?.name ?? "Unknown";
  }

  const search = query.trim().toLowerCase();
  const visibleFoods = foods.filter(
    (food) =>
      (search === "" || food.name.toLowerCase().includes(search)) &&
      (categoryFilter === "ALL" || food.categoryId === categoryFilter) &&
      matchesStatus(food, statusFilter),
  );

  function clearFilters() {
    setQuery("");
    setCategoryFilter("ALL");
    setStatusFilter("ALL");
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setEditor({ mode: "add" })}
          disabled={isAdding || activeCategories.length === 0}
          className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-orange-600 disabled:cursor-not-allowed disabled:bg-gray-200 disabled:text-gray-400 disabled:hover:bg-gray-200"
        >
          <Plus size={16} aria-hidden="true" />
          Add food
        </button>
        {activeCategories.length === 0 && (
          <p className="text-sm text-gray-600">
            Add or reactivate a category first.
          </p>
        )}
      </div>

      {isAdding && (
        <div className="mt-4">
          <FoodForm
            key="add"
            food={null}
            categories={activeCategories}
            onSave={async (input) => {
              const problem = await addFood(input);
              if (!problem) setEditor(null);
              return problem;
            }}
            onCancel={() => setEditor(null)}
          />
        </div>
      )}

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="relative sm:col-span-2">
          <label htmlFor="food-search" className="sr-only">
            Search food
          </label>
          <Search
            size={18}
            aria-hidden="true"
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            id="food-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by food name"
            className="w-full rounded-xl border border-gray-300 bg-white py-2.5 pl-10 pr-4 text-gray-900 placeholder:text-gray-400 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200"
          />
        </div>

        <div>
          <label htmlFor="food-category-filter" className="sr-only">
            Filter by category
          </label>
          <select
            id="food-category-filter"
            value={categoryFilter}
            onChange={(event) => setCategoryFilter(event.target.value)}
            className="w-full rounded-xl border border-gray-300 bg-white px-3 py-2.5 text-gray-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-200"
          >
            <option value="ALL">All categories</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
                {category.active ? "" : " (inactive)"}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div
        className="mt-3 flex gap-2 overflow-x-auto pb-1"
        role="group"
        aria-label="Filter by status"
      >
        {statusChips.map((chip) => {
          const isSelected = chip.value === statusFilter;
          const count = foods.filter((food) =>
            matchesStatus(food, chip.value),
          ).length;
          return (
            <button
              key={chip.value}
              type="button"
              onClick={() => setStatusFilter(chip.value)}
              aria-pressed={isSelected}
              className={`shrink-0 rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                isSelected
                  ? "border-orange-500 bg-orange-500 text-white"
                  : "border-gray-300 bg-white text-gray-700 hover:bg-gray-100"
              }`}
            >
              {chip.label} ({count})
            </button>
          );
        })}
      </div>

      <p className="mt-4 text-sm text-gray-500" aria-live="polite">
        Showing {visibleFoods.length} of {foods.length} items
      </p>

      {visibleFoods.length > 0 ? (
        <ul className="mt-4 space-y-4">
          {visibleFoods.map((food) =>
            editor?.mode === "edit" && editor.id === food.id ? (
              <li key={food.id}>
                <FoodForm
                  key={`edit-${food.id}`}
                  food={food}
                  categories={activeCategories}
                  onSave={async (input) => {
                    const problem = await updateFood(food.id, input);
                    if (!problem) setEditor(null);
                    return problem;
                  }}
                  onCancel={() => setEditor(null)}
                />
              </li>
            ) : (
              <FoodRow
                key={food.id}
                food={food}
                categoryName={categoryName(food.categoryId)}
                onEdit={() => setEditor({ mode: "edit", id: food.id })}
              />
            ),
          )}
        </ul>
      ) : (
        <div className="mt-4 rounded-2xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center">
          <p className="font-semibold text-gray-900">No food found</p>
          <p className="mt-1 text-sm text-gray-600">
            Nothing matches your search or filters.
          </p>
          <button
            type="button"
            onClick={clearFilters}
            className={`${smallButton} mt-4`}
          >
            Clear filters
          </button>
        </div>
      )}
    </div>
  );
}

function FoodRow({
  food,
  categoryName,
  onEdit,
}: {
  food: CatalogFood;
  categoryName: string;
  onEdit: () => void;
}) {
  const { setFoodActive, setFoodAvailable } = useAdminCatalog();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleAvailability() {
    setBusy(true);
    try {
      setError((await setFoodAvailable(food.id, !food.available)) ?? null);
    } finally {
      setBusy(false);
    }
  }

  async function handleActive() {
    if (
      food.active &&
      !window.confirm(
        `Deactivate "${food.name}"? It will be hidden from the menu. Past orders are not affected, and you can reactivate it later.`,
      )
    ) {
      return;
    }
    setBusy(true);
    try {
      setError((await setFoodActive(food.id, !food.active)) ?? null);
    } finally {
      setBusy(false);
    }
  }

  return (
    <li
      className={`rounded-2xl border border-gray-200 p-4 shadow-sm ${
        food.active ? "bg-white" : "bg-gray-50"
      }`}
    >
      <div className="flex gap-4">
        <div
          className={`flex h-20 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-orange-100 text-4xl ${
            food.active ? "" : "opacity-50"
          }`}
          aria-hidden="true"
        >
          {food.imagePreview ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={food.imagePreview}
              alt=""
              className="h-full w-full object-cover"
            />
          ) : (
            food.emoji
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h2 className="font-semibold text-gray-900">{food.name}</h2>
            <p className="font-semibold text-orange-600">
              {formatPrice(food.price)}
            </p>
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-gray-500">{categoryName}</span>
            {food.active ? (
              <span
                className={`rounded-full px-2.5 py-1 font-medium ${
                  food.available
                    ? "bg-green-100 text-green-700"
                    : "bg-gray-100 text-gray-600"
                }`}
              >
                {food.available ? "Available" : "Sold out"}
              </span>
            ) : (
              <span className="rounded-full bg-gray-200 px-2.5 py-1 font-medium text-gray-700">
                Inactive
              </span>
            )}
            {food.popular && (
              <span className="rounded-full bg-orange-100 px-2.5 py-1 font-medium text-orange-700">
                Popular
              </span>
            )}
          </div>

          <p className="mt-2 text-sm text-gray-600">{food.description}</p>
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-100 pt-4">
        {food.active && (
          <>
            <button
              type="button"
              disabled={busy}
              onClick={onEdit}
              className={smallButton}
            >
              Edit
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleAvailability()}
              className={smallButton}
            >
              {food.available ? "Mark sold out" : "Mark available"}
            </button>
          </>
        )}
        <button
          type="button"
          disabled={busy}
          onClick={() => void handleActive()}
          className={
            food.active
              ? "rounded-lg border border-red-300 bg-white px-3 py-2 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-60"
              : "rounded-lg bg-orange-500 px-3 py-2 text-sm font-semibold text-white transition-colors hover:bg-orange-600 disabled:opacity-60"
          }
        >
          {food.active ? "Deactivate" : "Reactivate"}
        </button>
      </div>

      {error && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {error}
        </p>
      )}
    </li>
  );
}
