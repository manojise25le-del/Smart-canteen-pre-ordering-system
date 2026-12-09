import type { Order } from "@/types/order";

const CLIENT_ORDERS_KEY = "smart-canteen-recent-orders";
const MAX_STORED_ORDERS = 20;

export function saveClientOrderSnapshot(order: Order): void {
  if (typeof window === "undefined") return;
  try {
    const existing = readClientOrderSnapshots();
    const filtered = existing.filter((entry) => entry.id !== order.id);
    const next = [order, ...filtered].slice(0, MAX_STORED_ORDERS);
    window.localStorage.setItem(CLIENT_ORDERS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage unavailability
  }
}

export function readClientOrderSnapshots(): Order[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CLIENT_ORDERS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as Order[]) : [];
  } catch {
    return [];
  }
}

export function mergeOrdersWithSnapshots(
  serverOrders: Order[],
  snapshots: Order[],
  activeUserId?: string | null,
): Order[] {
  const byId = new Map<string, Order>();
  for (const order of snapshots) {
    if (!order.userId || (activeUserId && order.userId === activeUserId)) {
      byId.set(order.id, order);
    }
  }
  for (const order of serverOrders) {
    const prev = byId.get(order.id);
    byId.set(order.id, {
      ...order,
      passToken: order.passToken ?? prev?.passToken,
    });
  }
  return Array.from(byId.values()).sort((a, b) =>
    b.placedAt.localeCompare(a.placedAt),
  );
}
