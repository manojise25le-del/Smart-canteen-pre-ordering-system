import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { validateCartInput } from "@/lib/cart-validation";
import { getInitialCategories, getInitialFoods } from "@/lib/mock-catalog";
import { getFoodById as getDefaultFoodById } from "@/lib/mock-data";
import { getOrderTotal } from "@/lib/mock-orders";
import { getBlockReason } from "@/lib/order-transitions";
import { hashPassword, verifyPassword } from "@/lib/server/auth";
import { signOrderPassToken } from "@/lib/server/order-token";
import { openSqliteDatabase } from "@/lib/server/sqlite";
import { sanitizeUpiReference } from "@/lib/upi";
import type { SqliteDatabase } from "@/lib/server/sqlite";
import {
  checkCategoryName,
  validateFoodForm,
} from "@/lib/validations/catalog";
import { normalizePhoneNumber } from "@/lib/validations/auth";
import { validateCheckout } from "@/lib/validations/checkout";
import type { CheckoutValues } from "@/lib/validations/checkout";
import type { PublicUser, UserRole } from "@/types/auth";
import type { CatalogFood, Category, FoodInput } from "@/types/catalog";
import type { FoodItem } from "@/types/food";
import type {
  Order,
  OrderItem,
  OrderStatus,
  PaymentMethodType,
  PaymentStatus,
} from "@/types/order";
import type { Penalty, PenaltyResolution, PenaltyStatus } from "@/types/penalty";

export interface StoredUser extends PublicUser {
  passwordHash: string;
  createdAt: string;
}

interface LegacyJsonDatabase {
  users?: StoredUser[];
  categories?: Category[];
  foods?: CatalogFood[];
  orders?: Order[];
  penalties?: Penalty[];
}

function pad(value: number): string {
  return String(value).padStart(2, "0");
}

export function formatLocalDate(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function formatLocalDateTime(date: Date): string {
  return `${formatLocalDate(date)}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function offsetLocalDate(daysOffset: number): string {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  return formatLocalDate(d);
}

function toPublicUser(user: StoredUser): PublicUser {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    employeeId: user.employeeId,
    role: user.role,
  };
}

function nextPrefixedId(prefix: string, ids: string[], digits: number): string {
  const highest = ids.reduce(
    (max, id) => Math.max(max, Number(id.replace(prefix, "")) || 0),
    0,
  );
  return `${prefix}${String(highest + 1).padStart(digits, "0")}`;
}

const SCHEMA_SQL = `
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT NOT NULL UNIQUE COLLATE NOCASE,
  phone TEXT NOT NULL,
  employee_id TEXT NOT NULL DEFAULT '',
  role TEXT NOT NULL CHECK (role IN ('USER', 'ADMIN')),
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS categories (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE,
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1))
);

CREATE TABLE IF NOT EXISTS foods (
  id TEXT PRIMARY KEY,
  category_id TEXT NOT NULL REFERENCES categories(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  name TEXT NOT NULL UNIQUE COLLATE NOCASE,
  description TEXT NOT NULL,
  price INTEGER NOT NULL CHECK (price >= 1),
  emoji TEXT NOT NULL DEFAULT '🍽️',
  image_preview TEXT,
  available INTEGER NOT NULL DEFAULT 1 CHECK (available IN (0, 1)),
  popular INTEGER NOT NULL DEFAULT 0 CHECK (popular IN (0, 1)),
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1))
);

CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY,
  order_number TEXT NOT NULL UNIQUE,
  user_id TEXT REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL,
  customer_name TEXT,
  customer_phone TEXT,
  customer_employee_id TEXT,
  pickup_date TEXT NOT NULL,
  pickup_time TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  order_status TEXT NOT NULL CHECK (order_status IN ('PLACED', 'CONFIRMED', 'PREPARING', 'READY', 'COMPLETED', 'CANCELLED', 'NO_SHOW')),
  payment_status TEXT NOT NULL CHECK (payment_status IN ('PENDING', 'PROCESSING', 'SUCCESS', 'FAILED', 'REFUNDED')),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('UPI', 'COUNTER')),
  payment_reference_id TEXT,
  placed_at TEXT NOT NULL,
  paid_at TEXT
);

CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY,
  order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  food_id TEXT NOT NULL REFERENCES foods(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  name TEXT NOT NULL,
  unit_price INTEGER NOT NULL CHECK (unit_price >= 0),
  quantity INTEGER NOT NULL CHECK (quantity >= 1),
  image_url TEXT
);

CREATE TABLE IF NOT EXISTS penalties (
  id TEXT PRIMARY KEY,
  user_id TEXT REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL,
  customer_name TEXT,
  order_id TEXT REFERENCES orders(id) ON UPDATE CASCADE ON DELETE SET NULL,
  order_number TEXT NOT NULL,
  amount INTEGER NOT NULL CHECK (amount >= 0),
  status TEXT NOT NULL CHECK (status IN ('UNPAID', 'PAID', 'WAIVED')),
  missed_date TEXT NOT NULL,
  resolved_at TEXT,
  resolved_how TEXT CHECK (resolved_how IN ('COUNTER', 'UPI', 'WAIVED') OR resolved_how IS NULL)
);

CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_placed_at ON orders(placed_at);
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_penalties_user_status ON penalties(user_id, status);
`;

function buildSeedData(): {
  users: StoredUser[];
  categories: Category[];
  foods: CatalogFood[];
  orders: Order[];
  penalties: Penalty[];
} {
  const today = offsetLocalDate(0);
  const yesterday = offsetLocalDate(-1);
  const twoDaysAgo = offsetLocalDate(-2);

  const users: StoredUser[] = [
    {
      id: "user-aarav",
      fullName: "Aarav Sharma",
      email: "aarav@example.com",
      phone: "9876543210",
      employeeId: "REF-1042",
      role: "USER",
      passwordHash: hashPassword("Student@123"),
      createdAt: `${twoDaysAgo}T09:00`,
    },
    {
      id: "user-rohan",
      fullName: "Rohan Verma",
      email: "rohan@example.com",
      phone: "9876543211",
      employeeId: "REF-1088",
      role: "USER",
      passwordHash: hashPassword("Student@123"),
      createdAt: `${twoDaysAgo}T09:15`,
    },
    {
      id: "user-admin",
      fullName: "Priya Nair",
      email: "admin@canteen.com",
      phone: "9876500001",
      employeeId: "STAFF-01",
      role: "ADMIN",
      passwordHash: hashPassword("Admin@123"),
      createdAt: `${twoDaysAgo}T08:00`,
    },
  ];

  const categories = getInitialCategories();
  const foods = getInitialFoods(categories);

  const img = (foodId: string) => getDefaultFoodById(foodId)?.imagePreview;

  const orders: Order[] = [
    {
      id: "order-105",
      orderNumber: "A105",
      userId: "user-aarav",
      customerName: "Aarav Sharma",
      customerPhone: "9876543210",
      customerEmployeeId: "REF-1042",
      items: [
        {
          id: "oi-105-1",
          foodId: "food-012",
          name: "Grilled Sandwich",
          unitPrice: 45,
          quantity: 1,
          imageUrl: img("food-012"),
        },
        {
          id: "oi-105-2",
          foodId: "food-009",
          name: "Masala Chai",
          unitPrice: 15,
          quantity: 1,
          imageUrl: img("food-009"),
        },
      ],
      pickupDate: today,
      pickupTime: "14:00",
      notes: "",
      orderStatus: "CONFIRMED",
      paymentStatus: "PENDING",
      paymentMethod: "COUNTER",
      placedAt: `${today}T12:55`,
    },
    {
      id: "order-104",
      orderNumber: "A104",
      userId: "user-aarav",
      customerName: "Aarav Sharma",
      customerPhone: "9876543210",
      customerEmployeeId: "REF-1042",
      items: [
        {
          id: "oi-104-1",
          foodId: "food-013",
          name: "Lunch Combo",
          unitPrice: 120,
          quantity: 1,
          imageUrl: img("food-013"),
        },
      ],
      pickupDate: today,
      pickupTime: "13:30",
      notes: "",
      orderStatus: "READY",
      paymentStatus: "SUCCESS",
      paymentMethod: "UPI",
      paymentReferenceId: "UPI2026A104",
      placedAt: `${today}T12:40`,
      paidAt: `${today}T12:40`,
    },
    {
      id: "order-103",
      orderNumber: "A103",
      userId: "user-aarav",
      customerName: "Aarav Sharma",
      customerPhone: "9876543210",
      customerEmployeeId: "REF-1042",
      items: [
        {
          id: "oi-103-1",
          foodId: "food-001",
          name: "Masala Dosa",
          unitPrice: 50,
          quantity: 1,
          imageUrl: img("food-001"),
        },
        {
          id: "oi-103-2",
          foodId: "food-007",
          name: "Samosa",
          unitPrice: 15,
          quantity: 2,
          imageUrl: img("food-007"),
        },
      ],
      pickupDate: today,
      pickupTime: "13:15",
      notes: "Less spicy chutney please",
      orderStatus: "PREPARING",
      paymentStatus: "SUCCESS",
      paymentMethod: "UPI",
      paymentReferenceId: "UPI2026A103",
      placedAt: `${today}T12:25`,
      paidAt: `${today}T12:25`,
    },
    {
      id: "order-102",
      orderNumber: "A102",
      userId: "user-aarav",
      customerName: "Aarav Sharma",
      customerPhone: "9876543210",
      customerEmployeeId: "REF-1042",
      items: [
        {
          id: "oi-102-1",
          foodId: "food-011",
          name: "Veg Burger",
          unitPrice: 60,
          quantity: 1,
          imageUrl: img("food-011"),
        },
        {
          id: "oi-102-2",
          foodId: "food-010",
          name: "Cold Coffee",
          unitPrice: 50,
          quantity: 1,
          imageUrl: img("food-010"),
        },
      ],
      pickupDate: today,
      pickupTime: "15:15",
      notes: "",
      orderStatus: "PLACED",
      paymentStatus: "PROCESSING",
      paymentMethod: "UPI",
      placedAt: `${today}T12:10`,
    },
    {
      id: "order-101",
      orderNumber: "A101",
      userId: "user-aarav",
      customerName: "Aarav Sharma",
      customerPhone: "9876543210",
      customerEmployeeId: "REF-1042",
      items: [
        {
          id: "oi-101-1",
          foodId: "food-004",
          name: "Veg Thali",
          unitPrice: 90,
          quantity: 1,
          imageUrl: img("food-004"),
        },
      ],
      pickupDate: yesterday,
      pickupTime: "13:00",
      notes: "",
      orderStatus: "COMPLETED",
      paymentStatus: "SUCCESS",
      paymentMethod: "UPI",
      paymentReferenceId: "UPI2026A101",
      placedAt: `${yesterday}T11:30`,
      paidAt: `${yesterday}T11:30`,
    },
    {
      id: "order-100",
      orderNumber: "A100",
      userId: "user-aarav",
      customerName: "Aarav Sharma",
      customerPhone: "9876543210",
      customerEmployeeId: "REF-1042",
      items: [
        {
          id: "oi-100-1",
          foodId: "food-002",
          name: "Idli Sambar",
          unitPrice: 40,
          quantity: 1,
          imageUrl: img("food-002"),
        },
        {
          id: "oi-100-2",
          foodId: "food-009",
          name: "Masala Chai",
          unitPrice: 15,
          quantity: 1,
          imageUrl: img("food-009"),
        },
      ],
      pickupDate: yesterday,
      pickupTime: "09:30",
      notes: "",
      orderStatus: "COMPLETED",
      paymentStatus: "SUCCESS",
      paymentMethod: "COUNTER",
      placedAt: `${yesterday}T08:45`,
      paidAt: `${yesterday}T09:32`,
    },
    {
      id: "order-099",
      orderNumber: "A099",
      userId: "user-rohan",
      customerName: "Rohan Verma",
      customerPhone: "9876543211",
      customerEmployeeId: "REF-1088",
      items: [
        {
          id: "oi-099-1",
          foodId: "food-004",
          name: "Veg Thali",
          unitPrice: 85,
          quantity: 1,
          imageUrl: img("food-004"),
        },
      ],
      pickupDate: yesterday,
      pickupTime: "13:15",
      notes: "",
      orderStatus: "NO_SHOW",
      paymentStatus: "PENDING",
      paymentMethod: "COUNTER",
      placedAt: `${yesterday}T12:15`,
    },
    {
      id: "order-098",
      orderNumber: "A098",
      userId: "user-aarav",
      customerName: "Aarav Sharma",
      customerPhone: "9876543210",
      customerEmployeeId: "REF-1042",
      items: [
        {
          id: "oi-098-1",
          foodId: "food-005",
          name: "Paneer Butter Masala Meal",
          unitPrice: 105,
          quantity: 1,
          imageUrl: img("food-005"),
        },
      ],
      pickupDate: twoDaysAgo,
      pickupTime: "13:00",
      notes: "",
      orderStatus: "CANCELLED",
      paymentStatus: "FAILED",
      paymentMethod: "UPI",
      placedAt: `${twoDaysAgo}T12:20`,
    },
  ];

  const penalties: Penalty[] = [
    {
      id: "pen-001",
      userId: "user-rohan",
      customerName: "Rohan Verma",
      orderNumber: "A097",
      amount: 45,
      status: "UNPAID",
      missedDate: twoDaysAgo,
    },
    {
      id: "pen-002",
      userId: "user-rohan",
      customerName: "Rohan Verma",
      orderId: "order-099",
      orderNumber: "A099",
      amount: 85,
      status: "UNPAID",
      missedDate: yesterday,
    },
    {
      id: "pen-094",
      userId: "user-aarav",
      customerName: "Aarav Sharma",
      orderNumber: "A094",
      amount: 60,
      status: "PAID",
      missedDate: twoDaysAgo,
      resolvedAt: `${yesterday}T13:10`,
      resolvedHow: "COUNTER",
    },
    {
      id: "pen-095",
      userId: "user-aarav",
      customerName: "Aarav Sharma",
      orderNumber: "A095",
      amount: 40,
      status: "WAIVED",
      missedDate: twoDaysAgo,
      resolvedAt: `${yesterday}T15:30`,
      resolvedHow: "WAIVED",
    },
  ];

  return { users, categories, foods, orders, penalties };
}

function loadLegacyJsonIfPresent(dataDir: string): LegacyJsonDatabase | null {
  try {
    const legacyPath = path.join(dataDir, "canteen-db.json");
    if (!fs.existsSync(/*turbopackIgnore: true*/ legacyPath)) return null;
    const raw = fs.readFileSync(/*turbopackIgnore: true*/ legacyPath, "utf8");
    return JSON.parse(raw) as LegacyJsonDatabase;
  } catch {
    return null;
  }
}

function insertSeedData(
  db: SqliteDatabase,
  data: {
    users: StoredUser[];
    categories: Category[];
    foods: CatalogFood[];
    orders: Order[];
    penalties: Penalty[];
  },
) {
  const insertUser = db.prepare(`
    INSERT INTO users (id, full_name, email, phone, employee_id, role, password_hash, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertCat = db.prepare(`
    INSERT INTO categories (id, name, active) VALUES (?, ?, ?)
  `);
  const insertFood = db.prepare(`
    INSERT INTO foods (id, category_id, name, description, price, emoji, image_preview, available, popular, active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertOrder = db.prepare(`
    INSERT INTO orders (
      id, order_number, user_id, customer_name, customer_phone, customer_employee_id,
      pickup_date, pickup_time, notes, order_status, payment_status, payment_method,
      payment_reference_id, placed_at, paid_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);
  const insertItem = db.prepare(`
    INSERT INTO order_items (id, order_id, food_id, name, unit_price, quantity, image_url)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);
  const insertPenalty = db.prepare(`
    INSERT INTO penalties (
      id, user_id, customer_name, order_id, order_number, amount, status,
      missed_date, resolved_at, resolved_how
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  db.exec("BEGIN;");
  try {
    for (const u of data.users) {
      insertUser.run(
        u.id,
        u.fullName,
        u.email,
        u.phone,
        u.employeeId ?? "",
        u.role,
        u.passwordHash,
        u.createdAt,
      );
    }
    for (const c of data.categories) {
      insertCat.run(c.id, c.name, c.active ? 1 : 0);
    }
    for (const f of data.foods) {
      const image =
        f.imagePreview ?? getDefaultFoodById(f.id)?.imagePreview ?? null;
      insertFood.run(
        f.id,
        f.categoryId,
        f.name,
        f.description,
        f.price,
        f.emoji,
        image,
        f.available ? 1 : 0,
        f.popular ? 1 : 0,
        f.active ? 1 : 0,
      );
    }
    for (const o of data.orders) {
      insertOrder.run(
        o.id,
        o.orderNumber,
        o.userId ?? null,
        o.customerName ?? null,
        o.customerPhone ?? null,
        o.customerEmployeeId ?? null,
        o.pickupDate,
        o.pickupTime,
        o.notes ?? "",
        o.orderStatus,
        o.paymentStatus,
        o.paymentMethod,
        o.paymentReferenceId ?? null,
        o.placedAt,
        o.paidAt ?? null,
      );
      for (const item of o.items) {
        const image =
          item.imageUrl ?? getDefaultFoodById(item.foodId)?.imagePreview ?? null;
        insertItem.run(
          item.id,
          o.id,
          item.foodId,
          item.name,
          item.unitPrice,
          item.quantity,
          image,
        );
      }
    }
    for (const p of data.penalties) {
      insertPenalty.run(
        p.id,
        p.userId ?? null,
        p.customerName ?? null,
        p.orderId ?? null,
        p.orderNumber,
        p.amount,
        p.status,
        p.missedDate,
        p.resolvedAt ?? null,
        p.resolvedHow ?? null,
      );
    }
    db.exec("COMMIT;");
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }
}

const globalForSqlite = globalThis as unknown as {
  __canteenSqliteDb?: SqliteDatabase;
};

function resolveDbDirectory(): string {
  const primaryDir = path.join(process.cwd(), "data");
  try {
    fs.mkdirSync(/*turbopackIgnore: true*/ primaryDir, { recursive: true });
    const testPath = path.join(primaryDir, ".write-check");
    fs.writeFileSync(/*turbopackIgnore: true*/ testPath, "ok", "utf8");
    fs.unlinkSync(/*turbopackIgnore: true*/ testPath);
    return primaryDir;
  } catch {
    const fallbackDir = path.join(os.tmpdir(), "smart-canteen-data");
    fs.mkdirSync(/*turbopackIgnore: true*/ fallbackDir, { recursive: true });
    return fallbackDir;
  }
}

function getDb(): SqliteDatabase {
  if (globalForSqlite.__canteenSqliteDb) {
    return globalForSqlite.__canteenSqliteDb;
  }

  const dataDir = resolveDbDirectory();
  const dbPath = path.join(dataDir, "canteen.db");
  const db = openSqliteDatabase(dbPath);
  db.exec(SCHEMA_SQL);

  const countRow = db.prepare("SELECT COUNT(*) AS cnt FROM users").get();
  const userCount = Number(countRow?.cnt ?? 0);

  if (userCount === 0) {
    const legacy = loadLegacyJsonIfPresent(dataDir);
    const seed = buildSeedData();
    insertSeedData(db, {
      users: legacy?.users?.length ? legacy.users : seed.users,
      categories: legacy?.categories?.length ? legacy.categories : seed.categories,
      foods: legacy?.foods?.length ? legacy.foods : seed.foods,
      orders: legacy?.orders?.length ? legacy.orders : seed.orders,
      penalties: legacy?.penalties?.length ? legacy.penalties : seed.penalties,
    });
  } else {
    syncDefaultCatalogUpdates(db);
  }

  globalForSqlite.__canteenSqliteDb = db;
  return db;
}

function syncDefaultCatalogUpdates(db: SqliteDatabase): void {
  const defaultCategories = getInitialCategories();
  const findCat = db.prepare(
    "SELECT id, name, active FROM categories WHERE LOWER(name) = LOWER(?)",
  );
  const insertCat = db.prepare(
    "INSERT INTO categories (id, name, active) VALUES (?, ?, ?)",
  );

  const resolvedCategories: Category[] = [];
  for (const cat of defaultCategories) {
    const existing = findCat.get(cat.name) as
      | { id: string; name: string; active: number }
      | undefined;
    if (existing) {
      resolvedCategories.push({
        id: existing.id,
        name: existing.name,
        active: Boolean(existing.active),
      });
    } else {
      insertCat.run(cat.id, cat.name, cat.active ? 1 : 0);
      resolvedCategories.push(cat);
    }
  }

  const defaultFoods = getInitialFoods(resolvedCategories);
  const findFood = db.prepare("SELECT id FROM foods WHERE id = ?");
  const insertFood = db.prepare(
    `INSERT INTO foods (id, category_id, name, description, price, emoji, image_preview, available, popular, active)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );

  for (const food of defaultFoods) {
    const existing = findFood.get(food.id);
    if (!existing) {
      insertFood.run(
        food.id,
        food.categoryId,
        food.name,
        food.description,
        food.price,
        food.emoji,
        food.imagePreview ?? null,
        food.available ? 1 : 0,
        food.popular ? 1 : 0,
        food.active ? 1 : 0,
      );
    }
  }

  db.prepare(
    `UPDATE foods
     SET image_preview = '/images/food/masala-chai-artisan.jpg',
         description = 'Velvety spiced tea brewed with ginger, green cardamom, and cinnamon'
     WHERE id = 'food-009' AND image_preview = '/images/food/masala-chai-kullad.jpg'`,
  ).run();

  db.prepare(
    `UPDATE order_items
     SET image_url = '/images/food/masala-chai-artisan.jpg'
     WHERE food_id = 'food-009' AND image_url = '/images/food/masala-chai-kullad.jpg'`,
  ).run();
}

function runInTransaction<T>(db: SqliteDatabase, fn: () => T): T {
  db.exec("BEGIN IMMEDIATE;");
  try {
    const res = fn();
    db.exec("COMMIT;");
    return res;
  } catch (err) {
    db.exec("ROLLBACK;");
    throw err;
  }
}

function mapUserRow(row: Record<string, unknown>): StoredUser {
  return {
    id: String(row.id),
    fullName: String(row.full_name),
    email: String(row.email),
    phone: String(row.phone),
    employeeId: String(row.employee_id ?? ""),
    role: row.role as UserRole,
    passwordHash: String(row.password_hash),
    createdAt: String(row.created_at),
  };
}

function mapCategoryRow(row: Record<string, unknown>): Category {
  return {
    id: String(row.id),
    name: String(row.name),
    active: Number(row.active) === 1,
  };
}

function mapCatalogFoodRow(row: Record<string, unknown>): CatalogFood {
  return {
    id: String(row.id),
    categoryId: String(row.category_id),
    name: String(row.name),
    description: String(row.description),
    price: Number(row.price),
    emoji: String(row.emoji),
    imagePreview: row.image_preview ? String(row.image_preview) : undefined,
    available: Number(row.available) === 1,
    popular: Number(row.popular) === 1,
    active: Number(row.active) === 1,
  };
}

function mapPenaltyRow(row: Record<string, unknown>): Penalty {
  return {
    id: String(row.id),
    userId: row.user_id ? String(row.user_id) : undefined,
    customerName: row.customer_name ? String(row.customer_name) : undefined,
    orderId: row.order_id ? String(row.order_id) : undefined,
    orderNumber: String(row.order_number),
    amount: Number(row.amount),
    status: row.status as PenaltyStatus,
    missedDate: String(row.missed_date),
    resolvedAt: row.resolved_at ? String(row.resolved_at) : undefined,
    resolvedHow: row.resolved_how
      ? (String(row.resolved_how) as PenaltyResolution)
      : undefined,
  };
}

function loadOrdersWithItems(
  db: SqliteDatabase,
  whereClause = "",
  params: unknown[] = [],
): Order[] {
  const orderRows = db
    .prepare(
      `SELECT * FROM orders ${whereClause} ORDER BY placed_at DESC, order_number DESC`,
    )
    .all(...params);

  if (orderRows.length === 0) return [];

  const itemRows = db
    .prepare("SELECT * FROM order_items ORDER BY rowid ASC")
    .all();

  const itemsByOrder = new Map<string, OrderItem[]>();
  for (const row of itemRows) {
    const orderId = String(row.order_id);
    const list = itemsByOrder.get(orderId) ?? [];
    list.push({
      id: String(row.id),
      foodId: String(row.food_id),
      name: String(row.name),
      unitPrice: Number(row.unit_price),
      quantity: Number(row.quantity),
      imageUrl: row.image_url ? String(row.image_url) : undefined,
    });
    itemsByOrder.set(orderId, list);
  }

  return orderRows.map((row) => ({
    id: String(row.id),
    orderNumber: String(row.order_number),
    userId: row.user_id ? String(row.user_id) : undefined,
    customerName: row.customer_name ? String(row.customer_name) : undefined,
    customerPhone: row.customer_phone ? String(row.customer_phone) : undefined,
    customerEmployeeId: row.customer_employee_id
      ? String(row.customer_employee_id)
      : undefined,
    items: itemsByOrder.get(String(row.id)) ?? [],
    pickupDate: String(row.pickup_date),
    pickupTime: String(row.pickup_time),
    notes: String(row.notes ?? ""),
    orderStatus: row.order_status as OrderStatus,
    paymentStatus: row.payment_status as PaymentStatus,
    paymentMethod: row.payment_method as PaymentMethodType,
    paymentReferenceId: row.payment_reference_id
      ? String(row.payment_reference_id)
      : undefined,
    placedAt: String(row.placed_at),
    paidAt: row.paid_at ? String(row.paid_at) : undefined,
  }));
}

// ============================================================================
// HEALTH
// ============================================================================

export async function getDatabaseHealth(): Promise<{
  database: string;
  menuItems: number;
  ordersCount: number;
}> {
  const db = getDb();
  const foods = db
    .prepare("SELECT COUNT(*) AS cnt FROM foods WHERE active = 1")
    .get();
  const orders = db.prepare("SELECT COUNT(*) AS cnt FROM orders").get();
  return {
    database: "sqlite",
    menuItems: Number(foods?.cnt ?? 0),
    ordersCount: Number(orders?.cnt ?? 0),
  };
}

// ============================================================================
// AUTH QUERIES & MUTATIONS
// ============================================================================

export async function findPublicUserById(
  userId: string,
): Promise<PublicUser | null> {
  const db = getDb();
  const row = db.prepare("SELECT * FROM users WHERE id = ?").get(userId);
  return row ? toPublicUser(mapUserRow(row)) : null;
}

const LEGACY_EMAIL_ALIASES: Record<string, string> = {
  "aarav@company.com": "aarav@example.com",
  "rohan@company.com": "rohan@example.com",
  "admin@company.com": "admin@canteen.com",
  "admin@arshfoods.com": "admin@canteen.com",
};

const DEMO_CUSTOMER_IDS = new Set(["user-aarav", "user-rohan"]);

export async function authenticateUser(
  email: string,
  password: string,
  requiredRole?: UserRole,
): Promise<
  { ok: true; user: PublicUser } | { ok: false; status: number; message: string }
> {
  const db = getDb();
  const normalized = email.trim().toLowerCase();
  const resolvedEmail = LEGACY_EMAIL_ALIASES[normalized] ?? normalized;
  const row = db.prepare("SELECT * FROM users WHERE email = ?").get(resolvedEmail);
  if (!row) {
    return { ok: false, status: 401, message: "Invalid email or password" };
  }
  const user = mapUserRow(row);
  const passwordMatches =
    verifyPassword(password, user.passwordHash) ||
    (DEMO_CUSTOMER_IDS.has(user.id) && password === "Customer@123");
  if (!passwordMatches) {
    return { ok: false, status: 401, message: "Invalid email or password" };
  }
  if (requiredRole && user.role !== requiredRole) {
    return {
      ok: false,
      status: 403,
      message:
        "This is a Customer account without canteen staff permissions. Switch to Customer Sign In or use admin@canteen.com.",
    };
  }
  return { ok: true, user: toPublicUser(user) };
}

export async function registerNewUser(input: {
  fullName: string;
  email: string;
  phone: string;
  employeeId: string;
  password: string;
}): Promise<
  { ok: true; user: PublicUser } | { ok: false; status: number; message: string }
> {
  const db = getDb();
  const email = input.email.trim().toLowerCase();
  const existing = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (existing) {
    return {
      ok: false,
      status: 409,
      message: "An account with this email already exists",
    };
  }

  const user: StoredUser = {
    id: `user-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    fullName: input.fullName.trim(),
    email,
    phone: normalizePhoneNumber(input.phone),
    employeeId: input.employeeId.trim().replace(/\s+/g, "-").toUpperCase(),
    role: "USER",
    passwordHash: hashPassword(input.password),
    createdAt: formatLocalDateTime(new Date()),
  };

  db.prepare(
    `INSERT INTO users (id, full_name, email, phone, employee_id, role, password_hash, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
  ).run(
    user.id,
    user.fullName,
    user.email,
    user.phone,
    user.employeeId,
    user.role,
    user.passwordHash,
    user.createdAt,
  );

  return { ok: true, user: toPublicUser(user) };
}

// ============================================================================
// PUBLIC MENU QUERIES
// ============================================================================

export async function getPublicMenu(options?: {
  includeInactive?: boolean;
}): Promise<{ foods: FoodItem[]; categories: string[] }> {
  const db = getDb();
  const activeCategories = db
    .prepare("SELECT name FROM categories WHERE active = 1 ORDER BY rowid ASC")
    .all()
    .map((row) => String(row.name));

  const sql = options?.includeInactive
    ? `SELECT f.*, c.name AS category_name
       FROM foods f
       JOIN categories c ON c.id = f.category_id
       ORDER BY f.rowid ASC`
    : `SELECT f.*, c.name AS category_name
       FROM foods f
       JOIN categories c ON c.id = f.category_id
       WHERE f.active = 1 AND c.active = 1
       ORDER BY f.rowid ASC`;

  const foods: FoodItem[] = db
    .prepare(sql)
    .all()
    .map((row) => ({
      id: String(row.id),
      name: String(row.name),
      description: String(row.description),
      price: Number(row.price),
      category: String(row.category_name),
      emoji: String(row.emoji),
      imagePreview: row.image_preview ? String(row.image_preview) : undefined,
      available: Number(row.available) === 1,
      popular: Number(row.popular) === 1,
    }));

  return { foods, categories: activeCategories };
}

export async function getPublicFoodById(id: string): Promise<FoodItem | null> {
  const db = getDb();
  const row = db
    .prepare(
      `SELECT f.*, c.name AS category_name
       FROM foods f
       JOIN categories c ON c.id = f.category_id
       WHERE f.id = ? AND f.active = 1 AND c.active = 1`,
    )
    .get(id);

  if (!row) return null;
  return {
    id: String(row.id),
    name: String(row.name),
    description: String(row.description),
    price: Number(row.price),
    category: String(row.category_name),
    emoji: String(row.emoji),
    imagePreview: row.image_preview ? String(row.image_preview) : undefined,
    available: Number(row.available) === 1,
    popular: Number(row.popular) === 1,
  };
}

// ============================================================================
// ORDERS & PENALTIES (USER / GUEST)
// ============================================================================

function withPassToken(order: Order): Order {
  return {
    ...order,
    passToken: signOrderPassToken(order),
  };
}

export async function getOrdersForViewer(
  userId: string | null,
  guestOrderIds: string[],
): Promise<Order[]> {
  const db = getDb();
  const guestSet = new Set(guestOrderIds);
  const all = loadOrdersWithItems(db);
  return all
    .filter((order) => {
      if (userId && order.userId === userId) return true;
      return guestSet.has(order.id);
    })
    .map(withPassToken);
}

export async function getOrderById(id: string): Promise<Order | null> {
  const db = getDb();
  const list = loadOrdersWithItems(db, "WHERE id = ?", [id]);
  return list[0] ? withPassToken(list[0]) : null;
}

export async function ensureOrderPersisted(fallback: Order): Promise<Order> {
  const existing = await getOrderById(fallback.id);
  if (existing) return existing;

  const db = getDb();
  return runInTransaction(db, () => {
    const again = loadOrdersWithItems(db, "WHERE id = ?", [fallback.id])[0];
    if (again) return withPassToken(again);

    const validUserId =
      fallback.userId &&
      db.prepare("SELECT id FROM users WHERE id = ?").get(fallback.userId)
        ? fallback.userId
        : null;

    db.prepare(
      `INSERT OR IGNORE INTO orders (
        id, order_number, user_id, customer_name, customer_phone, customer_employee_id,
        pickup_date, pickup_time, notes, order_status, payment_status, payment_method,
        payment_reference_id, placed_at, paid_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      fallback.id,
      fallback.orderNumber,
      validUserId,
      fallback.customerName ?? null,
      fallback.customerPhone ?? null,
      fallback.customerEmployeeId ?? null,
      fallback.pickupDate,
      fallback.pickupTime,
      fallback.notes ?? "",
      fallback.orderStatus,
      fallback.paymentStatus,
      fallback.paymentMethod,
      fallback.paymentReferenceId ?? null,
      fallback.placedAt,
      fallback.paidAt ?? null,
    );

    const insertItem = db.prepare(
      `INSERT OR IGNORE INTO order_items (id, order_id, food_id, name, unit_price, quantity, image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const item of fallback.items) {
      const validFoodId = db
        .prepare("SELECT id FROM foods WHERE id = ?")
        .get(item.foodId)
        ? item.foodId
        : "food-001";
      insertItem.run(
        item.id,
        fallback.id,
        validFoodId,
        item.name,
        item.unitPrice,
        item.quantity,
        item.imageUrl ?? null,
      );
    }

    const inserted = loadOrdersWithItems(db, "WHERE id = ?", [fallback.id])[0];
    return withPassToken(inserted ?? fallback);
  });
}

export async function getUnpaidPenaltiesForUser(
  userId: string | null,
): Promise<Penalty[]> {
  if (!userId) return [];
  const db = getDb();
  return db
    .prepare("SELECT * FROM penalties WHERE user_id = ? AND status = 'UNPAID'")
    .all(userId)
    .map(mapPenaltyRow);
}

export async function createOrder(input: {
  userId: string | null;
  items: unknown;
  checkout: CheckoutValues;
}): Promise<
  | { ok: true; order: Order }
  | {
      ok: false;
      status: number;
      message: string;
      fieldErrors?: Record<string, string>;
    }
> {
  const db = getDb();

  if (input.userId) {
    const unpaidCount = Number(
      db
        .prepare(
          "SELECT COUNT(*) AS cnt FROM penalties WHERE user_id = ? AND status = 'UNPAID'",
        )
        .get(input.userId)?.cnt ?? 0,
    );
    if (unpaidCount > 0) {
      return {
        ok: false,
        status: 409,
        message:
          "You have an unpaid penalty. Settle your penalty before placing a new order.",
      };
    }
  }

  const now = new Date();
  const fieldErrors = validateCheckout(input.checkout, now);
  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false,
      status: 422,
      message: "Please fix the highlighted checkout fields",
      fieldErrors: fieldErrors as Record<string, string>,
    };
  }

  const { foods: activeFoods } = await getPublicMenu();
  const cartCheck = validateCartInput({ items: input.items }, activeFoods);
  if (cartCheck.kind === "bad-request") {
    return { ok: false, status: 400, message: cartCheck.message };
  }
  if (cartCheck.kind === "invalid") {
    return {
      ok: false,
      status: 422,
      message: cartCheck.problems.map((p) => p.message).join(". "),
    };
  }

  return runInTransaction(db, () => {
    const existingNums = db
      .prepare("SELECT order_number FROM orders")
      .all()
      .map((r) => Number(String(r.order_number).replace(/\D/g, "")) || 0);
    const highestNum = Math.max(100, ...existingNums);
    const nextNum = highestNum + 1;
    const serverlessSuffix = process.env.VERCEL
      ? `-${Math.random().toString(36).slice(2, 5)}`
      : "";
    const orderId = `order-${nextNum}${serverlessSuffix}`;
    const orderNumber = `A${nextNum}`;
    const isCounter = input.checkout.paymentMethod === "COUNTER";
    const placedAt = formatLocalDateTime(now);

    const order: Order = {
      id: orderId,
      orderNumber,
      userId: input.userId ?? undefined,
      customerName: input.checkout.fullName.trim(),
      customerPhone: input.checkout.phone.replace(/[\s-]/g, ""),
      customerEmployeeId: input.checkout.employeeId.trim() || undefined,
      items: cartCheck.lines.map((line, idx) => {
        const matched = activeFoods.find((f) => f.id === line.foodId);
        return {
          id: `oi-${nextNum}-${idx + 1}`,
          foodId: line.foodId,
          name: line.name,
          unitPrice: line.unitPrice,
          quantity: line.quantity,
          imageUrl: matched?.imagePreview,
        };
      }),
      pickupDate: input.checkout.pickupDate,
      pickupTime: input.checkout.pickupTime,
      notes: input.checkout.notes.trim(),
      orderStatus: isCounter ? "CONFIRMED" : "PLACED",
      paymentStatus: isCounter ? "PENDING" : "PROCESSING",
      paymentMethod: input.checkout.paymentMethod,
      placedAt,
    };

    db.prepare(
      `INSERT INTO orders (
        id, order_number, user_id, customer_name, customer_phone, customer_employee_id,
        pickup_date, pickup_time, notes, order_status, payment_status, payment_method,
        payment_reference_id, placed_at, paid_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    ).run(
      order.id,
      order.orderNumber,
      order.userId ?? null,
      order.customerName ?? null,
      order.customerPhone ?? null,
      order.customerEmployeeId ?? null,
      order.pickupDate,
      order.pickupTime,
      order.notes,
      order.orderStatus,
      order.paymentStatus,
      order.paymentMethod,
      null,
      order.placedAt,
      null,
    );

    const insertItem = db.prepare(
      `INSERT INTO order_items (id, order_id, food_id, name, unit_price, quantity, image_url)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
    );
    for (const item of order.items) {
      insertItem.run(
        item.id,
        order.id,
        item.foodId,
        item.name,
        item.unitPrice,
        item.quantity,
        item.imageUrl ?? null,
      );
    }

    return { ok: true as const, order: withPassToken(order) };
  });
}

export async function confirmUpiPayment(
  orderId: string,
  fallbackOrder?: Order | null,
  transactionRef?: string,
): Promise<
  { ok: true; order: Order } | { ok: false; status: number; message: string }
> {
  const db = getDb();
  let order = await getOrderById(orderId);
  if (!order && fallbackOrder && fallbackOrder.id === orderId) {
    order = await ensureOrderPersisted(fallbackOrder);
  }
  if (!order) return { ok: false, status: 404, message: "Order not found" };
  if (order.paymentMethod !== "UPI") {
    return { ok: false, status: 400, message: "Order does not use UPI" };
  }
  if (order.paymentStatus === "SUCCESS") {
    return { ok: true, order: withPassToken(order) };
  }

  const nowText = formatLocalDateTime(new Date());
  const nextStatus: OrderStatus =
    order.orderStatus === "PLACED" ? "CONFIRMED" : order.orderStatus;
  const customRef = sanitizeUpiReference(transactionRef);
  const refId =
    customRef ??
    `UPI${new Date().getFullYear()}${order.orderNumber}${Math.floor(100 + Math.random() * 900)}`;

  db.prepare(
    `UPDATE orders
     SET payment_status = 'SUCCESS', order_status = ?, paid_at = ?, payment_reference_id = ?
     WHERE id = ?`,
  ).run(nextStatus, nowText, refId, orderId);

  const updated = await getOrderById(orderId);
  return { ok: true, order: withPassToken(updated!) };
}

export async function failUpiPayment(
  orderId: string,
  fallbackOrder?: Order | null,
): Promise<
  { ok: true; order: Order } | { ok: false; status: number; message: string }
> {
  const db = getDb();
  let order = await getOrderById(orderId);
  if (!order && fallbackOrder && fallbackOrder.id === orderId) {
    order = await ensureOrderPersisted(fallbackOrder);
  }
  if (!order) return { ok: false, status: 404, message: "Order not found" };

  db.prepare(
    "UPDATE orders SET payment_status = 'FAILED', order_status = 'CANCELLED' WHERE id = ?",
  ).run(orderId);

  const updated = await getOrderById(orderId);
  return { ok: true, order: withPassToken(updated!) };
}

export async function cancelOrderByCustomer(
  orderId: string,
  userId: string | null,
  guestOrderIds: string[],
  fallbackOrder?: Order | null,
): Promise<
  { ok: true; order: Order } | { ok: false; status: number; message: string }
> {
  const db = getDb();
  let order = await getOrderById(orderId);
  const recoveredByToken = Boolean(
    !order && fallbackOrder && fallbackOrder.id === orderId,
  );
  if (recoveredByToken && fallbackOrder) {
    order = await ensureOrderPersisted(fallbackOrder);
  }
  if (!order) return { ok: false, status: 404, message: "Order not found" };

  const ownsOrder =
    recoveredByToken ||
    (userId && order.userId === userId) ||
    guestOrderIds.includes(order.id) ||
    Boolean(fallbackOrder && fallbackOrder.id === order.id);
  if (!ownsOrder) {
    return {
      ok: false,
      status: 403,
      message: "Not authorized to cancel this order",
    };
  }

  if (order.orderStatus !== "PLACED" && order.orderStatus !== "CONFIRMED") {
    return {
      ok: false,
      status: 409,
      message: "Orders can only be cancelled before preparation starts",
    };
  }

  const nextPaymentStatus: PaymentStatus =
    order.paymentStatus === "SUCCESS" ? "REFUNDED" : order.paymentStatus;

  db.prepare(
    "UPDATE orders SET order_status = 'CANCELLED', payment_status = ? WHERE id = ?",
  ).run(nextPaymentStatus, orderId);

  const updated = await getOrderById(orderId);
  return { ok: true, order: withPassToken(updated!) };
}

export async function payUserPenaltiesByUpi(
  userId: string,
): Promise<{ settledCount: number; resolvedAt: string }> {
  const db = getDb();
  const nowText = formatLocalDateTime(new Date());
  const info = db
    .prepare(
      `UPDATE penalties
       SET status = 'PAID', resolved_at = ?, resolved_how = 'UPI'
       WHERE user_id = ? AND status = 'UNPAID'`,
    )
    .run(nowText, userId);

  return { settledCount: info.changes, resolvedAt: nowText };
}

// ============================================================================
// ADMIN OPERATIONS
// ============================================================================

export async function getAdminOrdersAndPenalties(): Promise<{
  orders: Order[];
  penalties: Penalty[];
}> {
  const db = getDb();
  const orders = loadOrdersWithItems(db);
  const penalties = db
    .prepare("SELECT * FROM penalties ORDER BY rowid DESC")
    .all()
    .map(mapPenaltyRow);
  return { orders, penalties };
}

export async function adminChangeOrderStatus(
  orderId: string,
  next: OrderStatus,
): Promise<
  | { ok: true; orders: Order[]; penalties: Penalty[] }
  | { ok: false; status: number; message: string }
> {
  const db = getDb();
  const order = await getOrderById(orderId);
  if (!order) return { ok: false, status: 404, message: "Order not found" };

  const reason = getBlockReason(order, next);
  if (reason) return { ok: false, status: 409, message: reason };

  const createsPenalty =
    next === "NO_SHOW" &&
    order.paymentMethod === "COUNTER" &&
    order.paymentStatus === "PENDING";

  const nextPaymentStatus: PaymentStatus =
    next === "CANCELLED" && order.paymentStatus === "SUCCESS"
      ? "REFUNDED"
      : order.paymentStatus;

  runInTransaction(db, () => {
    db.prepare(
      "UPDATE orders SET order_status = ?, payment_status = ? WHERE id = ?",
    ).run(next, nextPaymentStatus, orderId);

    if (createsPenalty) {
      const exists = db
        .prepare("SELECT id FROM penalties WHERE order_id = ?")
        .get(order.id);
      if (!exists) {
        db.prepare(
          `INSERT INTO penalties (
            id, user_id, customer_name, order_id, order_number, amount, status, missed_date
          ) VALUES (?, ?, ?, ?, ?, ?, 'UNPAID', ?)`,
        ).run(
          `pen-${order.id}`,
          order.userId ?? null,
          order.customerName ?? null,
          order.id,
          order.orderNumber,
          getOrderTotal(order),
          order.pickupDate,
        );
      }
    }
  });

  const updated = await getAdminOrdersAndPenalties();
  return { ok: true, ...updated };
}

export async function adminMarkOrderCounterPaid(
  orderId: string,
): Promise<
  | { ok: true; orders: Order[]; penalties: Penalty[] }
  | { ok: false; status: number; message: string }
> {
  const db = getDb();
  const order = await getOrderById(orderId);
  if (!order) return { ok: false, status: 404, message: "Order not found" };
  if (order.paymentMethod !== "COUNTER") {
    return {
      ok: false,
      status: 400,
      message: "Only counter payments can be marked paid here",
    };
  }
  if (order.paymentStatus !== "PENDING") {
    return { ok: false, status: 409, message: "This payment is not pending" };
  }
  if (order.orderStatus === "CANCELLED" || order.orderStatus === "NO_SHOW") {
    return { ok: false, status: 409, message: "This order is closed" };
  }

  db.prepare(
    "UPDATE orders SET payment_status = 'SUCCESS', paid_at = ? WHERE id = ?",
  ).run(formatLocalDateTime(new Date()), orderId);

  const updated = await getAdminOrdersAndPenalties();
  return { ok: true, ...updated };
}

export async function adminResolvePenalty(
  penaltyId: string,
  action: "mark_paid" | "waive",
): Promise<
  | { ok: true; penalties: Penalty[] }
  | { ok: false; status: number; message: string }
> {
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM penalties WHERE id = ?")
    .get(penaltyId);
  if (!row) {
    return { ok: false, status: 404, message: "Penalty not found" };
  }
  if (String(row.status) !== "UNPAID") {
    return {
      ok: false,
      status: 409,
      message: "This penalty is already settled",
    };
  }

  const nextStatus: PenaltyStatus = action === "mark_paid" ? "PAID" : "WAIVED";
  const resolvedHow: PenaltyResolution =
    action === "mark_paid" ? "COUNTER" : "WAIVED";

  db.prepare(
    "UPDATE penalties SET status = ?, resolved_at = ?, resolved_how = ? WHERE id = ?",
  ).run(nextStatus, formatLocalDateTime(new Date()), resolvedHow, penaltyId);

  const penalties = db
    .prepare("SELECT * FROM penalties ORDER BY rowid DESC")
    .all()
    .map(mapPenaltyRow);
  return { ok: true, penalties };
}

export async function getAdminCatalog(): Promise<{
  categories: Category[];
  foods: CatalogFood[];
}> {
  const db = getDb();
  const categories = db
    .prepare("SELECT * FROM categories ORDER BY rowid ASC")
    .all()
    .map(mapCategoryRow);
  const foods = db
    .prepare("SELECT * FROM foods ORDER BY rowid DESC")
    .all()
    .map(mapCatalogFoodRow);
  return { categories, foods };
}

export async function adminAddCategory(
  name: string,
): Promise<
  | { ok: true; categories: Category[]; foods: CatalogFood[] }
  | { ok: false; status: number; message: string }
> {
  const db = getDb();
  const problem = checkCategoryName(name);
  if (problem) return { ok: false, status: 422, message: problem };

  const trimmed = name.trim();
  const duplicate = db
    .prepare("SELECT id FROM categories WHERE name = ?")
    .get(trimmed);
  if (duplicate) {
    return {
      ok: false,
      status: 409,
      message: "A category with this name already exists",
    };
  }

  const existingIds = db
    .prepare("SELECT id FROM categories")
    .all()
    .map((r) => String(r.id));
  const id = nextPrefixedId("cat-", existingIds, 1);

  db.prepare("INSERT INTO categories (id, name, active) VALUES (?, ?, 1)").run(
    id,
    trimmed,
  );

  return { ok: true, ...(await getAdminCatalog()) };
}

export async function adminRenameCategory(
  id: string,
  name: string,
): Promise<
  | { ok: true; categories: Category[]; foods: CatalogFood[] }
  | { ok: false; status: number; message: string }
> {
  const db = getDb();
  const existing = db.prepare("SELECT id FROM categories WHERE id = ?").get(id);
  if (!existing) {
    return { ok: false, status: 404, message: "Category not found" };
  }

  const problem = checkCategoryName(name);
  if (problem) return { ok: false, status: 422, message: problem };

  const trimmed = name.trim();
  const duplicate = db
    .prepare("SELECT id FROM categories WHERE name = ? AND id != ?")
    .get(trimmed, id);
  if (duplicate) {
    return {
      ok: false,
      status: 409,
      message: "A category with this name already exists",
    };
  }

  db.prepare("UPDATE categories SET name = ? WHERE id = ?").run(trimmed, id);
  return { ok: true, ...(await getAdminCatalog()) };
}

export async function adminSetCategoryActive(
  id: string,
  active: boolean,
): Promise<
  | { ok: true; categories: Category[]; foods: CatalogFood[] }
  | { ok: false; status: number; message: string }
> {
  const db = getDb();
  const existing = db.prepare("SELECT id FROM categories WHERE id = ?").get(id);
  if (!existing) {
    return { ok: false, status: 404, message: "Category not found" };
  }

  if (!active) {
    const activeCount = Number(
      db
        .prepare(
          "SELECT COUNT(*) AS cnt FROM foods WHERE category_id = ? AND active = 1",
        )
        .get(id)?.cnt ?? 0,
    );
    if (activeCount > 0) {
      return {
        ok: false,
        status: 409,
        message: `Deactivate or move the ${activeCount} active food ${activeCount === 1 ? "item" : "items"} in this category first`,
      };
    }
  }

  db.prepare("UPDATE categories SET active = ? WHERE id = ?").run(
    active ? 1 : 0,
    id,
  );
  return { ok: true, ...(await getAdminCatalog()) };
}

function checkFoodBusinessRules(
  db: SqliteDatabase,
  input: FoodInput,
  ignoreId?: string,
): string | undefined {
  const formErrors = validateFoodForm({
    name: input.name,
    description: input.description,
    price: String(input.price),
    categoryId: input.categoryId,
    popular: input.popular,
    available: input.available,
  });
  const firstErr = Object.values(formErrors)[0];
  if (firstErr) return firstErr;

  const category = db
    .prepare("SELECT active FROM categories WHERE id = ?")
    .get(input.categoryId);
  if (!category) return "Choose a valid category";
  if (Number(category.active) !== 1) {
    return "That category is inactive. Reactivate it first";
  }

  const trimmedName = input.name.trim();
  const dup = ignoreId
    ? db
        .prepare("SELECT id FROM foods WHERE name = ? AND id != ?")
        .get(trimmedName, ignoreId)
    : db.prepare("SELECT id FROM foods WHERE name = ?").get(trimmedName);
  if (dup) return "A food with this name already exists";

  if (
    input.imagePreview &&
    !input.imagePreview.startsWith("data:image/") &&
    !input.imagePreview.startsWith("/")
  ) {
    return "Invalid food image format";
  }
  return undefined;
}

export async function adminAddFood(
  input: FoodInput,
): Promise<
  | { ok: true; categories: Category[]; foods: CatalogFood[] }
  | { ok: false; status: number; message: string }
> {
  const db = getDb();
  const problem = checkFoodBusinessRules(db, input);
  if (problem) return { ok: false, status: 422, message: problem };

  const existingIds = db
    .prepare("SELECT id FROM foods")
    .all()
    .map((r) => String(r.id));
  const id = nextPrefixedId("food-", existingIds, 3);

  db.prepare(
    `INSERT INTO foods (
      id, category_id, name, description, price, emoji, image_preview, available, popular, active
    ) VALUES (?, ?, ?, ?, ?, '🍽️', ?, ?, ?, 1)`,
  ).run(
    id,
    input.categoryId,
    input.name.trim(),
    input.description.trim(),
    input.price,
    input.imagePreview ?? null,
    input.available ? 1 : 0,
    input.popular ? 1 : 0,
  );

  return { ok: true, ...(await getAdminCatalog()) };
}

export async function adminUpdateFood(
  id: string,
  input: FoodInput,
): Promise<
  | { ok: true; categories: Category[]; foods: CatalogFood[] }
  | { ok: false; status: number; message: string }
> {
  const db = getDb();
  const food = db.prepare("SELECT active FROM foods WHERE id = ?").get(id);
  if (!food) return { ok: false, status: 404, message: "Food not found" };
  if (Number(food.active) !== 1) {
    return {
      ok: false,
      status: 409,
      message: "Reactivate this food before editing it",
    };
  }

  const problem = checkFoodBusinessRules(db, input, id);
  if (problem) return { ok: false, status: 422, message: problem };

  db.prepare(
    `UPDATE foods
     SET name = ?, description = ?, price = ?, category_id = ?, popular = ?, available = ?, image_preview = ?
     WHERE id = ?`,
  ).run(
    input.name.trim(),
    input.description.trim(),
    input.price,
    input.categoryId,
    input.popular ? 1 : 0,
    input.available ? 1 : 0,
    input.imagePreview ?? null,
    id,
  );

  return { ok: true, ...(await getAdminCatalog()) };
}

export async function adminSetFoodActive(
  id: string,
  active: boolean,
): Promise<
  | { ok: true; categories: Category[]; foods: CatalogFood[] }
  | { ok: false; status: number; message: string }
> {
  const db = getDb();
  const food = db.prepare("SELECT category_id FROM foods WHERE id = ?").get(id);
  if (!food) return { ok: false, status: 404, message: "Food not found" };

  if (active) {
    const category = db
      .prepare("SELECT name, active FROM categories WHERE id = ?")
      .get(String(food.category_id));
    if (!category || Number(category.active) !== 1) {
      return {
        ok: false,
        status: 409,
        message: `Reactivate the "${String(category?.name ?? "category")}" category first`,
      };
    }
  }

  db.prepare("UPDATE foods SET active = ? WHERE id = ?").run(
    active ? 1 : 0,
    id,
  );
  return { ok: true, ...(await getAdminCatalog()) };
}

export async function adminSetFoodAvailable(
  id: string,
  available: boolean,
): Promise<
  | { ok: true; categories: Category[]; foods: CatalogFood[] }
  | { ok: false; status: number; message: string }
> {
  const db = getDb();
  const food = db.prepare("SELECT active FROM foods WHERE id = ?").get(id);
  if (!food) return { ok: false, status: 404, message: "Food not found" };
  if (Number(food.active) !== 1) {
    return { ok: false, status: 409, message: "Reactivate this food first" };
  }

  db.prepare("UPDATE foods SET available = ? WHERE id = ?").run(
    available ? 1 : 0,
    id,
  );
  return { ok: true, ...(await getAdminCatalog()) };
}
