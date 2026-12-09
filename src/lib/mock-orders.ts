import type { Order, OrderStatus } from "@/types/order";

// Sample orders for this step only. Phase 7 replaces them with real database orders.
export const orders: Order[] = [
    {
    id: "order-098",
    orderNumber: "A098",
    items: [
      { id: "oi-098-1", foodId: "food-005", name: "Paneer Butter Masala Meal", unitPrice: 105, quantity: 1 },
    ],
    pickupDate: "2026-11-24",
    pickupTime: "13:00",
    notes: "",
    orderStatus: "CANCELLED",
    paymentStatus: "FAILED",
    paymentMethod: "UPI",
    placedAt: "2026-11-24T12:20",
  },
      {
    id: "order-105",
    orderNumber: "A105",
    items: [
      { id: "oi-105-1", foodId: "food-012", name: "Grilled Sandwich", unitPrice: 45, quantity: 1 },
      { id: "oi-105-2", foodId: "food-009", name: "Masala Chai", unitPrice: 15, quantity: 1 },
    ],
    pickupDate: "2026-11-26",
    pickupTime: "14:00",
    notes: "",
    orderStatus: "CONFIRMED",
    paymentStatus: "PENDING",
    paymentMethod: "COUNTER",
    placedAt: "2026-11-26T12:55",
  },
  {
    id: "order-104",
    orderNumber: "A104",
    items: [
      { id: "oi-104-1", foodId: "food-013", name: "Lunch Combo", unitPrice: 120, quantity: 1 },
    ],
    pickupDate: "2026-11-26",
    pickupTime: "13:30",
    notes: "",
    orderStatus: "READY",
    paymentStatus: "SUCCESS",
    paymentMethod: "UPI",
    placedAt: "2026-11-26T12:50",
  },
  {
    id: "order-103",
    orderNumber: "A103",
    items: [
      { id: "oi-103-1", foodId: "food-002", name: "Idli Sambar", unitPrice: 40, quantity: 2 },
    ],
    pickupDate: "2026-11-26",
    pickupTime: "13:45",
    notes: "Less chutney please",
    orderStatus: "PLACED",
    paymentStatus: "PENDING",
    paymentMethod: "UPI",
    placedAt: "2026-11-26T12:45",
  },
  {
    id: "order-102",
    orderNumber: "A102",
    items: [
      { id: "oi-102-1", foodId: "food-001", name: "Masala Dosa", unitPrice: 50, quantity: 1 },
      { id: "oi-102-2", foodId: "food-009", name: "Masala Chai", unitPrice: 15, quantity: 2 },
    ],
    pickupDate: "2026-11-26",
    pickupTime: "13:15",
    notes: "Less spicy",
    orderStatus: "PREPARING",
    paymentStatus: "SUCCESS",
    paymentMethod: "UPI",
    placedAt: "2026-11-26T12:40",
  },
  {
    id: "order-101",
    orderNumber: "A101",
    items: [
      // Veg Thali cost 85 when this was bought. The menu says 90 today.
      { id: "oi-101-1", foodId: "food-004", name: "Veg Thali", unitPrice: 85, quantity: 1 },
      { id: "oi-101-2", foodId: "food-007", name: "Samosa", unitPrice: 15, quantity: 2 },
    ],
    pickupDate: "2026-11-25",
    pickupTime: "13:00",
    notes: "",
    orderStatus: "COMPLETED",
    paymentStatus: "SUCCESS",
    paymentMethod: "UPI",
    placedAt: "2026-11-25T12:30",
  },
  {
    id: "order-100",
    orderNumber: "A100",
    items: [
      { id: "oi-100-1", foodId: "food-010", name: "Cold Coffee", unitPrice: 50, quantity: 1 },
      { id: "oi-100-2", foodId: "food-011", name: "Veg Burger", unitPrice: 60, quantity: 1 },
    ],
    pickupDate: "2026-11-24",
    pickupTime: "16:00",
    notes: "",
    orderStatus: "CANCELLED",
    paymentStatus: "REFUNDED",
    paymentMethod: "UPI",
    placedAt: "2026-11-24T15:10",
  },
];

export function getOrderById(id: string): Order | undefined {
  return orders.find((order) => order.id === id);
}

// Total = sum of (price paid at the time x quantity). Never the current menu price.
export function getOrderTotal(order: Order): number {
  return order.items.reduce(
    (sum, item) => sum + item.unitPrice * item.quantity,
    0,
  );
}

// An order is "active" until it is completed or cancelled.
const ACTIVE_STATUSES: OrderStatus[] = [
  "PLACED",
  "CONFIRMED",
  "PREPARING",
  "READY",
];

export function isActiveOrder(order: Order): boolean {
  return ACTIVE_STATUSES.includes(order.orderStatus);
}

export function getOrdersNewestFirst(): Order[] {
  // [...orders] makes a copy, so sorting never changes the original list.
  return [...orders].sort((a, b) => b.placedAt.localeCompare(a.placedAt));
}