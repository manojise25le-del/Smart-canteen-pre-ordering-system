export interface SqliteStatement {
  run: (...params: unknown[]) => { changes: number; lastInsertRowid: number | bigint };
  get: (...params: unknown[]) => Record<string, unknown> | undefined;
  all: (...params: unknown[]) => Record<string, unknown>[];
}

export interface SqliteDatabase {
  exec: (sql: string) => void;
  prepare: (sql: string) => SqliteStatement;
  close: () => void;
}

interface SqliteModule {
  DatabaseSync: new (path: string) => SqliteDatabase;
}

export function openSqliteDatabase(dbPath: string): SqliteDatabase {
  const proc = process as unknown as {
    getBuiltinModule?: (name: string) => unknown;
  };
  const sqlite = proc.getBuiltinModule?.("node:sqlite") as
    | SqliteModule
    | undefined;
  if (!sqlite?.DatabaseSync) {
    throw new Error("Built-in node:sqlite module is unavailable in this runtime.");
  }
  const db = new sqlite.DatabaseSync(dbPath);
  db.exec("PRAGMA foreign_keys = ON;");
  try {
    db.exec("PRAGMA journal_mode = WAL;");
  } catch {
    // Fall back to default journal mode if WAL is restricted on serverless temp volumes
  }
  return db;
}
