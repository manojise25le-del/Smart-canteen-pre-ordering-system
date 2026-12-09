const SCANNED_TABLE_STORAGE_KEY = "smart-canteen-qr-table";

export function normalizeTableCode(raw: string): string {
  return raw
    .trim()
    .replace(/[^A-Za-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .toUpperCase()
    .slice(0, 20);
}

export function buildMenuOrderPath(options?: {
  table?: string;
  category?: string;
  includeQrSource?: boolean;
}): string {
  const params = new URLSearchParams();
  const table = options?.table ? normalizeTableCode(options.table) : "";
  const category = options?.category?.trim() ?? "";

  if (table) {
    params.set("table", table);
  }
  if (category && category !== "All") {
    params.set("category", category);
  }
  if (options?.includeQrSource ?? true) {
    params.set("source", "qr");
  }

  const query = params.toString();
  return query ? `/menu?${query}` : "/menu";
}

export function buildMenuOrderUrl(
  baseOrigin: string,
  options?: {
    table?: string;
    category?: string;
    includeQrSource?: boolean;
  },
): string {
  const trimmed = baseOrigin.trim().replace(/\/+$/, "");
  const cleanOrigin =
    trimmed && !/^https?:\/\//i.test(trimmed) ? `https://${trimmed}` : trimmed;
  const path = buildMenuOrderPath(options);
  return cleanOrigin ? `${cleanOrigin}${path}` : path;
}

export function saveScannedTableCode(table: string): void {
  if (typeof window === "undefined") return;
  const clean = normalizeTableCode(table);
  if (!clean) return;
  try {
    window.localStorage.setItem(SCANNED_TABLE_STORAGE_KEY, clean);
  } catch {
    // Ignore storage unavailability
  }
}

export function readScannedTableCode(): string {
  if (typeof window === "undefined") return "";
  try {
    return window.localStorage.getItem(SCANNED_TABLE_STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

export function clearScannedTableCode(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(SCANNED_TABLE_STORAGE_KEY);
  } catch {
    // Ignore storage unavailability
  }
}
