"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";
import { useAuth } from "@/components/AuthProvider";
import { getOrderTotal } from "@/lib/mock-orders";
import { playNewOrderSound, prepareSound } from "@/lib/notification-sound";
import type { Order, OrderStatus, PaymentMethodType } from "@/types/order";
import type { Penalty } from "@/types/penalty";

export interface NewOrderAlert {
  orderId: string;
  orderNumber: string;
  total: number;
  paymentMethod: PaymentMethodType;
}

interface AdminOrdersContextValue {
  orders: Order[];
  penalties: Penalty[];
  isLoading: boolean;
  refreshOrders: () => Promise<void>;
  changeStatus: (
    orderId: string,
    next: OrderStatus,
  ) => Promise<string | undefined>;
  markCounterPaid: (orderId: string) => Promise<string | undefined>;
  verifyUpiPaid: (
    orderId: string,
    transactionRef?: string,
  ) => Promise<string | undefined>;
  markPenaltyPaid: (penaltyId: string) => Promise<string | undefined>;
  waivePenalty: (penaltyId: string) => Promise<string | undefined>;
  soundEnabled: boolean;
  toggleSound: () => void;
  testSound: () => void;
  newOrderAlert: NewOrderAlert | null;
  dismissAlert: () => void;
}

const AdminOrdersContext = createContext<AdminOrdersContextValue | null>(null);

export function AdminOrdersProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [penalties, setPenalties] = useState<Penalty[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(false);
  const [newOrderAlert, setNewOrderAlert] = useState<NewOrderAlert | null>(
    null,
  );
  const knownIdsRef = useRef<Set<string> | null>(null);
  const soundEnabledRef = useRef(soundEnabled);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
  }, [soundEnabled]);

  const refreshOrders = useCallback(async () => {
    if (user?.role !== "ADMIN") return;
    try {
      const res = await fetch("/api/admin/orders", { cache: "no-store" });
      if (!res.ok) return;
      const data = (await res.json()) as {
        orders: Order[];
        penalties: Penalty[];
      };

      const prevKnown = knownIdsRef.current;
      if (prevKnown !== null) {
        const newestArrival = data.orders.find(
          (order) =>
            !prevKnown.has(order.id) &&
            order.orderStatus !== "CANCELLED" &&
            order.orderStatus !== "COMPLETED",
        );
        if (newestArrival) {
          setNewOrderAlert({
            orderId: newestArrival.id,
            orderNumber: newestArrival.orderNumber,
            total: getOrderTotal(newestArrival),
            paymentMethod: newestArrival.paymentMethod,
          });
          if (soundEnabledRef.current) {
            playNewOrderSound();
          }
        }
      }
      knownIdsRef.current = new Set(data.orders.map((o) => o.id));
      setOrders(data.orders);
      setPenalties(data.penalties);
    } finally {
      setIsLoading(false);
    }
  }, [user?.role]);

  useEffect(() => {
    let active = true;
    async function initialSync() {
      if (user?.role !== "ADMIN") {
        knownIdsRef.current = null;
        await Promise.resolve();
        if (active) setIsLoading(false);
        return;
      }
      await refreshOrders();
    }
    void initialSync();

    if (user?.role !== "ADMIN") {
      return () => {
        active = false;
      };
    }

    const timer = setInterval(() => {
      if (document.visibilityState === "visible") {
        void refreshOrders();
      }
    }, 4000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [user?.role, refreshOrders]);

  const changeStatus = useCallback(
    async (orderId: string, next: OrderStatus): Promise<string | undefined> => {
      try {
        const res = await fetch(`/api/admin/orders/${orderId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ orderStatus: next }),
        });
        const data = (await res.json()) as {
          orders?: Order[];
          penalties?: Penalty[];
          error?: string;
        };
        if (!res.ok || !data.orders) {
          return data.error ?? "Failed to update order status";
        }
        knownIdsRef.current = new Set(data.orders.map((o) => o.id));
        setOrders(data.orders);
        if (data.penalties) setPenalties(data.penalties);
        return undefined;
      } catch {
        return "Network error while updating order status";
      }
    },
    [],
  );

  const markCounterPaid = useCallback(
    async (orderId: string): Promise<string | undefined> => {
      try {
        const res = await fetch(`/api/admin/orders/${orderId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "mark_counter_paid" }),
        });
        const data = (await res.json()) as {
          orders?: Order[];
          penalties?: Penalty[];
          error?: string;
        };
        if (!res.ok || !data.orders) {
          return data.error ?? "Failed to mark counter payment as paid";
        }
        knownIdsRef.current = new Set(data.orders.map((o) => o.id));
        setOrders(data.orders);
        if (data.penalties) setPenalties(data.penalties);
        return undefined;
      } catch {
        return "Network error while updating payment";
      }
    },
    [],
  );

  const verifyUpiPaid = useCallback(
    async (
      orderId: string,
      transactionRef?: string,
    ): Promise<string | undefined> => {
      try {
        const res = await fetch(`/api/admin/orders/${orderId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "verify_upi_payment",
            transactionRef,
          }),
        });
        const data = (await res.json()) as {
          orders?: Order[];
          penalties?: Penalty[];
          error?: string;
        };
        if (!res.ok || !data.orders) {
          return data.error ?? "Failed to verify UPI payment";
        }
        knownIdsRef.current = new Set(data.orders.map((o) => o.id));
        setOrders(data.orders);
        if (data.penalties) setPenalties(data.penalties);
        return undefined;
      } catch {
        return "Network error while verifying UPI payment";
      }
    },
    [],
  );

  const resolvePenalty = useCallback(
    async (
      penaltyId: string,
      action: "mark_paid" | "waive",
    ): Promise<string | undefined> => {
      try {
        const res = await fetch(`/api/admin/penalties/${penaltyId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action }),
        });
        const data = (await res.json()) as {
          penalties?: Penalty[];
          error?: string;
        };
        if (!res.ok || !data.penalties) {
          return data.error ?? "Failed to update penalty";
        }
        setPenalties(data.penalties);
        return undefined;
      } catch {
        return "Network error while updating penalty";
      }
    },
    [],
  );

  const markPenaltyPaid = useCallback(
    (penaltyId: string) => resolvePenalty(penaltyId, "mark_paid"),
    [resolvePenalty],
  );

  const waivePenalty = useCallback(
    (penaltyId: string) => resolvePenalty(penaltyId, "waive"),
    [resolvePenalty],
  );

  const toggleSound = useCallback(() => {
    if (soundEnabled) {
      setSoundEnabled(false);
      return;
    }
    if (prepareSound()) {
      setSoundEnabled(true);
      playNewOrderSound();
    }
  }, [soundEnabled]);

  const testSound = useCallback(() => {
    playNewOrderSound();
  }, []);

  const dismissAlert = useCallback(() => {
    setNewOrderAlert(null);
  }, []);

  return (
    <AdminOrdersContext.Provider
      value={{
        orders,
        penalties,
        isLoading,
        refreshOrders,
        changeStatus,
        markCounterPaid,
        verifyUpiPaid,
        markPenaltyPaid,
        waivePenalty,
        soundEnabled,
        toggleSound,
        testSound,
        newOrderAlert,
        dismissAlert,
      }}
    >
      {children}
    </AdminOrdersContext.Provider>
  );
}

export function useAdminOrders(): AdminOrdersContextValue {
  const value = useContext(AdminOrdersContext);
  if (value === null) {
    throw new Error("useAdminOrders must be used inside AdminOrdersProvider");
  }
  return value;
}
