import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Pool, neon } from "@neondatabase/serverless";
import type { NeonQueryFunction, PoolClient } from "@neondatabase/serverless";
import { openSqliteDatabase } from "@/lib/server/sqlite";
import type { SqliteDatabase } from "@/lib/server/sqlite";

export type DbKind = "postgres" | "sqlite";

export interface DbTx {
  readonly kind: DbKind;
  readonly seqCol: "row_seq" | "rowid";
  all<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<T[]>;
  get<T = Record<string, unknown>>(
    sql: string,
    params?: unknown[],
  ): Promise<T | undefined>;
  run(sql: string, params?: unknown[]): Promise<{ changes: number }>;
  insertIgnore(
    tableAndColumns: string,
    placeholders: string,
    params?: unknown[],
  ): Promise<{ changes: number }>;
}

export interface DbClient extends DbTx {
  transaction<T>(fn: (tx: DbTx) => Promise<T>): Promise<T>;
  withOrderLock<T>(fn: (tx: DbTx) => Promise<T>): Promise<T>;
}

const POSTGRES_DDL_STATEMENTS: string[] = [
  `CREATE TABLE IF NOT EXISTS users (
    row_seq BIGSERIAL,
    id TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    phone TEXT NOT NULL,
    employee_id TEXT NOT NULL DEFAULT '',
    role TEXT NOT NULL CHECK (role IN ('USER', 'ADMIN')),
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_lower ON users (LOWER(email))`,
  `CREATE TABLE IF NOT EXISTS categories (
    row_seq BIGSERIAL,
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL UNIQUE,
    active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1))
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_categories_name_lower ON categories (LOWER(name))`,
  `CREATE TABLE IF NOT EXISTS foods (
    row_seq BIGSERIAL,
    id TEXT PRIMARY KEY,
    category_id TEXT NOT NULL REFERENCES categories(id) ON UPDATE CASCADE ON DELETE RESTRICT,
    name TEXT NOT NULL UNIQUE,
    description TEXT NOT NULL,
    price INTEGER NOT NULL CHECK (price >= 1),
    emoji TEXT NOT NULL DEFAULT '🍽️',
    image_preview TEXT,
    available INTEGER NOT NULL DEFAULT 1 CHECK (available IN (0, 1)),
    popular INTEGER NOT NULL DEFAULT 0 CHECK (popular IN (0, 1)),
    active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0, 1))
  )`,
  `CREATE UNIQUE INDEX IF NOT EXISTS idx_foods_name_lower ON foods (LOWER(name))`,
  `CREATE INDEX IF NOT EXISTS idx_foods_category_active ON foods(category_id, active)`,
  `CREATE TABLE IF NOT EXISTS orders (
    row_seq BIGSERIAL,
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
  )`,
  `CREATE INDEX IF NOT EXISTS idx_orders_user_id ON orders(user_id)`,
  `CREATE INDEX IF NOT EXISTS idx_orders_placed_at ON orders(placed_at)`,
  `CREATE TABLE IF NOT EXISTS order_items (
    row_seq BIGSERIAL,
    id TEXT PRIMARY KEY,
    order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    food_id TEXT NOT NULL REFERENCES foods(id) ON UPDATE CASCADE ON DELETE RESTRICT,
    name TEXT NOT NULL,
    unit_price INTEGER NOT NULL CHECK (unit_price >= 0),
    quantity INTEGER NOT NULL CHECK (quantity >= 1),
    image_url TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id)`,
  `CREATE TABLE IF NOT EXISTS penalties (
    row_seq BIGSERIAL,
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
  )`,
  `CREATE INDEX IF NOT EXISTS idx_penalties_user_status ON penalties(user_id, status)`,
];

const SQLITE_SCHEMA_SQL = `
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

export function toPgPlaceholders(sql: string): string {
  let index = 1;
  let inSingleQuote = false;
  let result = "";
  for (let i = 0; i < sql.length; i += 1) {
    const ch = sql[i];
    if (ch === "'") {
      result += ch;
      if (inSingleQuote && sql[i + 1] === "'") {
        result += "'";
        i += 1;
      } else {
        inSingleQuote = !inSingleQuote;
      }
      continue;
    }
    if (!inSingleQuote && ch === "?") {
      result += `$${index}`;
      index += 1;
      continue;
    }
    result += ch;
  }
  return result;
}

export function resolveLocalDataDirectory(): string {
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

class SqliteClient implements DbClient {
  readonly kind = "sqlite" as const;
  readonly seqCol = "rowid" as const;
  private readonly db: SqliteDatabase;

  constructor(db: SqliteDatabase) {
    this.db = db;
  }

  async all<T = Record<string, unknown>>(
    sql: string,
    params: unknown[] = [],
  ): Promise<T[]> {
    return this.db.prepare(sql).all(...params) as T[];
  }

  async get<T = Record<string, unknown>>(
    sql: string,
    params: unknown[] = [],
  ): Promise<T | undefined> {
    return this.db.prepare(sql).get(...params) as T | undefined;
  }

  async run(sql: string, params: unknown[] = []): Promise<{ changes: number }> {
    const info = this.db.prepare(sql).run(...params);
    return { changes: info.changes };
  }

  async insertIgnore(
    tableAndColumns: string,
    placeholders: string,
    params: unknown[] = [],
  ): Promise<{ changes: number }> {
    return this.run(
      `INSERT OR IGNORE INTO ${tableAndColumns} VALUES (${placeholders})`,
      params,
    );
  }

  async transaction<T>(fn: (tx: DbTx) => Promise<T>): Promise<T> {
    this.db.exec("BEGIN IMMEDIATE;");
    try {
      const result = await fn(this);
      this.db.exec("COMMIT;");
      return result;
    } catch (error) {
      this.db.exec("ROLLBACK;");
      throw error;
    }
  }

  async withOrderLock<T>(fn: (tx: DbTx) => Promise<T>): Promise<T> {
    return this.transaction(fn);
  }
}

class PgTx implements DbTx {
  readonly kind = "postgres" as const;
  readonly seqCol = "row_seq" as const;
  private readonly client: PoolClient;

  constructor(client: PoolClient) {
    this.client = client;
  }

  async all<T = Record<string, unknown>>(
    sql: string,
    params: unknown[] = [],
  ): Promise<T[]> {
    const res = await this.client.query(toPgPlaceholders(sql), params);
    return res.rows as T[];
  }

  async get<T = Record<string, unknown>>(
    sql: string,
    params: unknown[] = [],
  ): Promise<T | undefined> {
    const rows = await this.all<T>(sql, params);
    return rows[0];
  }

  async run(sql: string, params: unknown[] = []): Promise<{ changes: number }> {
    const res = await this.client.query(toPgPlaceholders(sql), params);
    return { changes: Number(res.rowCount ?? 0) };
  }

  async insertIgnore(
    tableAndColumns: string,
    placeholders: string,
    params: unknown[] = [],
  ): Promise<{ changes: number }> {
    return this.run(
      `INSERT INTO ${tableAndColumns} VALUES (${placeholders}) ON CONFLICT (id) DO NOTHING`,
      params,
    );
  }
}

class PostgresClient implements DbClient {
  readonly kind = "postgres" as const;
  readonly seqCol = "row_seq" as const;
  private readonly sqlHttp: NeonQueryFunction<false, true>;
  private readonly pool: Pool;

  constructor(connectionString: string) {
    this.sqlHttp = neon(connectionString, { fullResults: true });
    this.pool = new Pool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 15000,
      connectionTimeoutMillis: 8000,
    });
    this.pool.on("error", (err: unknown) => {
      console.error("[arsh-foods-db] Neon pool error:", err);
    });
  }

  async all<T = Record<string, unknown>>(
    sql: string,
    params: unknown[] = [],
  ): Promise<T[]> {
    const res = await this.sqlHttp.query(toPgPlaceholders(sql), params);
    return res.rows as T[];
  }

  async get<T = Record<string, unknown>>(
    sql: string,
    params: unknown[] = [],
  ): Promise<T | undefined> {
    const rows = await this.all<T>(sql, params);
    return rows[0];
  }

  async run(sql: string, params: unknown[] = []): Promise<{ changes: number }> {
    const res = await this.sqlHttp.query(toPgPlaceholders(sql), params);
    return { changes: Number(res.rowCount ?? 0) };
  }

  async insertIgnore(
    tableAndColumns: string,
    placeholders: string,
    params: unknown[] = [],
  ): Promise<{ changes: number }> {
    return this.run(
      `INSERT INTO ${tableAndColumns} VALUES (${placeholders}) ON CONFLICT (id) DO NOTHING`,
      params,
    );
  }

  async transaction<T>(fn: (tx: DbTx) => Promise<T>): Promise<T> {
    const client = await this.pool.connect();
    try {
      await client.query("BEGIN");
      const tx = new PgTx(client);
      const result = await fn(tx);
      await client.query("COMMIT");
      return result;
    } catch (error) {
      try {
        await client.query("ROLLBACK");
      } catch {
        // Ignore rollback errors if connection already closed
      }
      throw error;
    } finally {
      client.release();
    }
  }

  async withOrderLock<T>(fn: (tx: DbTx) => Promise<T>): Promise<T> {
    return this.transaction(async (tx) => {
      await tx.run("SELECT pg_advisory_xact_lock(4242)");
      return fn(tx);
    });
  }
}

export async function initializeSchemaAndSeed(
  onSeed: (tx: DbTx) => Promise<void>,
  onSync: (db: DbClient) => Promise<void>,
): Promise<DbClient> {
  const pgUrl =
    process.env.DATABASE_URL?.trim() || process.env.POSTGRES_URL?.trim() || "";

  if (pgUrl) {
    try {
      const client = new PostgresClient(pgUrl);
      await client.run("SELECT 1 AS ok");
      for (const ddl of POSTGRES_DDL_STATEMENTS) {
        await client.run(ddl);
      }

      const seeded = await client.transaction(async (tx) => {
        await tx.run("SELECT pg_advisory_xact_lock(4141)");
        const countRow = await tx.get<{ cnt: string | number }>(
          "SELECT COUNT(*) AS cnt FROM users",
        );
        if (Number(countRow?.cnt ?? 0) === 0) {
          await onSeed(tx);
          return true;
        }
        return false;
      });

      if (!seeded) {
        await onSync(client);
      }

      return client;
    } catch (err) {
      if (process.env.VERCEL) {
        throw err;
      }
      console.warn(
        "[arsh-foods-db] Neon Postgres unreachable in local dev; falling back to local SQLite:",
        err instanceof Error ? err.message : String(err),
      );
    }
  }

  const dataDir = resolveLocalDataDirectory();
  const dbPath = path.join(dataDir, "canteen.db");
  const rawDb = openSqliteDatabase(dbPath);
  rawDb.exec(SQLITE_SCHEMA_SQL);

  const client = new SqliteClient(rawDb);
  const countRow = await client.get<{ cnt: number }>(
    "SELECT COUNT(*) AS cnt FROM users",
  );
  if (Number(countRow?.cnt ?? 0) === 0) {
    await client.transaction(async (tx) => {
      await onSeed(tx);
    });
  } else {
    await onSync(client);
  }
  return client;
}
