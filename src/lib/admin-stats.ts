import { getOrderTotal } from "@/lib/mock-orders";
import { getPenaltyTotal } from "@/lib/mock-penalties";
import type { CatalogFood } from "@/types/catalog";
import type { Order, OrderStatus } from "@/types/order";
import type { Penalty } from "@/types/penalty";

function pad(n: number): string {
  return String(n).padStart(2, "0");
}

/** Current business date (IST) in YYYY-MM-DD format. */
export function getLocalTodayDate(now = new Date()): string {
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000);
  return `${ist.getUTCFullYear()}-${pad(ist.getUTCMonth() + 1)}-${pad(ist.getUTCDate())}`;
}

export function getDashboardStats(
  allOrders: Order[],
  penalties: Penalty[],
  foods: CatalogFood[],
) {
  const today = getLocalTodayDate();
  const todaysOrders = allOrders.filter((order) =>
    order.placedAt.startsWith(today),
  );

  const countToday = (...statuses: OrderStatus[]) =>
    todaysOrders.filter((order) => statuses.includes(order.orderStatus)).length;

  // Revenue counts only orders whose payment succeeded today.
  const revenueToday = todaysOrders
    .filter((order) => order.paymentStatus === "SUCCESS")
    .reduce((sum, order) => sum + getOrderTotal(order), 0);

  // Counter orders waiting to be collected and paid for.
  const counterToCollect = allOrders.filter(
    (order) =>
      order.paymentMethod === "COUNTER" &&
      order.paymentStatus === "PENDING" &&
      order.orderStatus !== "CANCELLED" &&
      order.orderStatus !== "NO_SHOW",
  );

  const unpaidPenalties = penalties.filter(
    (penalty) => penalty.status === "UNPAID",
  );

  const activeFoods = foods.filter((food) => food.active);
  const soldOutCount = activeFoods.filter((food) => !food.available).length;

  return {
    today,
    ordersToday: todaysOrders.length,
    revenueToday,
    pendingToday: countToday("PLACED", "CONFIRMED"),
    preparingToday: countToday("PREPARING"),
    readyToday: countToday("READY"),
    completedToday: countToday("COMPLETED"),
    foodCount: activeFoods.length,
    soldOutCount,
    counterToCollectCount: counterToCollect.length,
    counterToCollectAmount: counterToCollect.reduce(
      (sum, order) => sum + getOrderTotal(order),
      0,
    ),
    unpaidPenaltyCount: unpaidPenalties.length,
    unpaidPenaltyAmount: getPenaltyTotal(unpaidPenalties),
    recentOrders: allOrders.slice(0, 5),
  };
}
