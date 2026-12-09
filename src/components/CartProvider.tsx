"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";
import { MAX_QUANTITY } from "@/lib/cart-rules";
import { foodItems as defaultFoodItems } from "@/lib/mock-data";
import type { CartEntry, CartLine } from "@/lib/mock-cart";
import type { FoodItem } from "@/types/food";

export { MAX_QUANTITY };
const STORAGE_KEY = "smart-canteen-cart-v1";

interface CartContextValue {
  lines: CartLine[];
  itemCount: number;
  subtotal: number;
  total: number;
  isReady: boolean;
  refreshCatalog: () => Promise<void>;
  addItem: (foodId: string, quantity?: number) => string | undefined;
  setQuantity: (foodId: string, quantity: number) => string | undefined;
  removeItem: (foodId: string) => void;
  clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

function parseStoredCart(text: string | null): CartEntry[] {
  if (!text) return [];
  try {
    const data: unknown = JSON.parse(text);
    if (!Array.isArray(data)) return [];

    const entries: CartEntry[] = [];
    for (const item of data) {
      if (typeof item !== "object" || item === null) continue;
      const { foodId, quantity } = item as Record<string, unknown>;
      if (typeof foodId !== "string" || !foodId) continue;
      if (typeof quantity !== "number" || !Number.isInteger(quantity)) continue;
      if (quantity < 1 || quantity > MAX_QUANTITY) continue;
      if (entries.some((entry) => entry.foodId === foodId)) continue;
      entries.push({ foodId, quantity });
    }
    return entries;
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [entries, setEntries] = useState<CartEntry[]>([]);
  const [catalog, setCatalog] = useState<FoodItem[]>(defaultFoodItems);
  const [isReady, setIsReady] = useState(false);

  const refreshCatalog = useCallback(async () => {
    try {
      const res = await fetch("/api/menu", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as { foods?: FoodItem[] };
      if (Array.isArray(data.foods)) {
        setCatalog(data.foods);
      }
    } catch {
      // Keep current catalog if offline
    }
  }, []);

  useEffect(() => {
    const load = () => {
      let saved: string | null = null;
      try {
        saved = window.localStorage.getItem(STORAGE_KEY);
      } catch {
        // Storage unavailable
      }
      setEntries(parseStoredCart(saved));
      setIsReady(true);
      void refreshCatalog();
    };
    const timer = setTimeout(load, 0);

    const onStorage = (event: StorageEvent) => {
      if (event.key === STORAGE_KEY || event.key === null) {
        setEntries(parseStoredCart(event.newValue));
      }
    };
    const onFocus = () => {
      void refreshCatalog();
    };
    window.addEventListener("storage", onStorage);
    window.addEventListener("focus", onFocus);

    return () => {
      clearTimeout(timer);
      window.removeEventListener("storage", onStorage);
      window.removeEventListener("focus", onFocus);
    };
  }, [refreshCatalog]);

  useEffect(() => {
    if (!isReady) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
    } catch {
      // Ignore quota/private mode errors
    }
  }, [entries, isReady]);

  const lines = useMemo<CartLine[]>(
    () =>
      entries.flatMap((entry) => {
        const food = catalog.find((item) => item.id === entry.foodId);
        return food ? [{ food, quantity: entry.quantity }] : [];
      }),
    [entries, catalog],
  );

  const totals = useMemo(() => {
    const itemCount = lines.reduce((sum, line) => sum + line.quantity, 0);
    const subtotal = lines.reduce(
      (sum, line) => sum + line.food.price * line.quantity,
      0,
    );
    return { itemCount, subtotal, total: subtotal };
  }, [lines]);

  const addItem = useCallback(
    (foodId: string, quantity = 1): string | undefined => {
      if (!isReady) return "Your cart is still loading. Please try again.";

      const food = catalog.find((item) => item.id === foodId);
      if (!food) return "That food item is no longer on the menu";
      if (!food.available) return `${food.name} is sold out`;
      if (!Number.isInteger(quantity) || quantity < 1) {
        return "Choose a quantity of at least 1";
      }

      const current =
        entries.find((entry) => entry.foodId === foodId)?.quantity ?? 0;
      if (current + quantity > MAX_QUANTITY) {
        return current > 0
          ? `You can order at most ${MAX_QUANTITY} of one item. You already have ${current} in your cart.`
          : `You can order at most ${MAX_QUANTITY} of one item.`;
      }

      setEntries((list) => {
        const existing = list.find((entry) => entry.foodId === foodId);
        if (existing) {
          return list.map((entry) =>
            entry.foodId === foodId
              ? {
                  ...entry,
                  quantity: Math.min(MAX_QUANTITY, entry.quantity + quantity),
                }
              : entry,
          );
        }
        return [...list, { foodId, quantity }];
      });
      return undefined;
    },
    [catalog, entries, isReady],
  );

  const setQuantity = useCallback(
    (foodId: string, quantity: number): string | undefined => {
      if (!Number.isInteger(quantity) || quantity < 1) {
        return "Quantity must be at least 1";
      }
      if (quantity > MAX_QUANTITY) {
        return `You can order at most ${MAX_QUANTITY} of one item`;
      }
      if (!entries.some((entry) => entry.foodId === foodId)) {
        return "That item is not in your cart";
      }

      setEntries((list) =>
        list.map((entry) =>
          entry.foodId === foodId ? { ...entry, quantity } : entry,
        ),
      );
      return undefined;
    },
    [entries],
  );

  const removeItem = useCallback((foodId: string) => {
    setEntries((list) => list.filter((entry) => entry.foodId !== foodId));
  }, []);

  const clearCart = useCallback(() => {
    setEntries([]);
  }, []);

  return (
    <CartContext.Provider
      value={{
        lines,
        itemCount: totals.itemCount,
        subtotal: totals.subtotal,
        total: totals.total,
        isReady,
        refreshCatalog,
        addItem,
        setQuantity,
        removeItem,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart(): CartContextValue {
  const value = useContext(CartContext);
  if (value === null) {
    throw new Error("useCart must be used inside CartProvider");
  }
  return value;
}
