"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
} from "react";
import type { ReactNode } from "react";
import { useAuth } from "@/components/AuthProvider";
import { useCart } from "@/components/CartProvider";
import type { CatalogFood, Category, FoodInput } from "@/types/catalog";

interface AdminCatalogContextValue {
  categories: Category[];
  foods: CatalogFood[];
  isLoading: boolean;
  addCategory: (name: string) => Promise<string | undefined>;
  renameCategory: (id: string, name: string) => Promise<string | undefined>;
  setCategoryActive: (
    id: string,
    active: boolean,
  ) => Promise<string | undefined>;
  addFood: (input: FoodInput) => Promise<string | undefined>;
  updateFood: (id: string, input: FoodInput) => Promise<string | undefined>;
  setFoodActive: (id: string, active: boolean) => Promise<string | undefined>;
  setFoodAvailable: (
    id: string,
    available: boolean,
  ) => Promise<string | undefined>;
}

const AdminCatalogContext = createContext<AdminCatalogContextValue | null>(null);

export function AdminCatalogProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const { refreshCatalog } = useCart();
  const [categories, setCategories] = useState<Category[]>([]);
  const [foods, setFoods] = useState<CatalogFood[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function syncCatalog() {
      if (user?.role !== "ADMIN") {
        await Promise.resolve();
        if (active) setIsLoading(false);
        return;
      }
      try {
        const res = await fetch("/api/admin/catalog", { cache: "no-store" });
        if (!res.ok || !active) return;
        const data = (await res.json()) as {
          categories: Category[];
          foods: CatalogFood[];
        };
        if (!active) return;
        setCategories(data.categories);
        setFoods(data.foods);
      } finally {
        if (active) setIsLoading(false);
      }
    }
    void syncCatalog();
    return () => {
      active = false;
    };
  }, [user?.role]);

  const runCatalogMutation = useCallback(
    async (
      url: string,
      method: "POST" | "PATCH",
      body: Record<string, unknown>,
    ): Promise<string | undefined> => {
      try {
        const res = await fetch(url, {
          method,
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data = (await res.json()) as {
          categories?: Category[];
          foods?: CatalogFood[];
          error?: string;
        };
        if (!res.ok || !data.categories || !data.foods) {
          return data.error ?? "Unable to save changes";
        }
        setCategories(data.categories);
        setFoods(data.foods);
        void refreshCatalog();
        return undefined;
      } catch {
        return "Network error while saving catalog changes";
      }
    },
    [refreshCatalog],
  );

  const addCategory = useCallback(
    (name: string) =>
      runCatalogMutation("/api/admin/categories", "POST", { name }),
    [runCatalogMutation],
  );

  const renameCategory = useCallback(
    (id: string, name: string) =>
      runCatalogMutation(`/api/admin/categories/${id}`, "PATCH", { name }),
    [runCatalogMutation],
  );

  const setCategoryActive = useCallback(
    (id: string, active: boolean) =>
      runCatalogMutation(`/api/admin/categories/${id}`, "PATCH", { active }),
    [runCatalogMutation],
  );

  const addFood = useCallback(
    (input: FoodInput) =>
      runCatalogMutation("/api/admin/foods", "POST", { ...input }),
    [runCatalogMutation],
  );

  const updateFood = useCallback(
    (id: string, input: FoodInput) =>
      runCatalogMutation(`/api/admin/foods/${id}`, "PATCH", { ...input }),
    [runCatalogMutation],
  );

  const setFoodActive = useCallback(
    (id: string, active: boolean) =>
      runCatalogMutation(`/api/admin/foods/${id}`, "PATCH", { active }),
    [runCatalogMutation],
  );

  const setFoodAvailable = useCallback(
    (id: string, available: boolean) =>
      runCatalogMutation(`/api/admin/foods/${id}`, "PATCH", { available }),
    [runCatalogMutation],
  );

  return (
    <AdminCatalogContext.Provider
      value={{
        categories,
        foods,
        isLoading,
        addCategory,
        renameCategory,
        setCategoryActive,
        addFood,
        updateFood,
        setFoodActive,
        setFoodAvailable,
      }}
    >
      {children}
    </AdminCatalogContext.Provider>
  );
}

export function useAdminCatalog(): AdminCatalogContextValue {
  const value = useContext(AdminCatalogContext);
  if (value === null) {
    throw new Error("useAdminCatalog must be used inside AdminCatalogProvider");
  }
  return value;
}
