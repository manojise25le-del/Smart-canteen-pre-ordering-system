import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import { requireAdmin } from "@/lib/server/admin-guard";
import { adminAddCategory } from "@/lib/server/store";

export async function POST(request: Request) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonError("Request body must be valid JSON", 400);
  }

  const name = typeof body.name === "string" ? body.name : "";
  const result = await adminAddCategory(name);
  if (!result.ok) return jsonError(result.message, result.status);

  return NextResponse.json(
    { categories: result.categories, foods: result.foods },
    { status: 201 },
  );
}
