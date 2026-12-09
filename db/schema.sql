-- Smart Canteen Relational Database Schema (SQLite)

PRAGMA foreign_keys = ON;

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
