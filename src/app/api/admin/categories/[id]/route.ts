import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import { requireAdmin } from "@/lib/server/admin-guard";
import {
  adminRenameCategory,
  adminSetCategoryActive,
} from "@/lib/server/store";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonError("Request body must be valid JSON", 400);
  }

  const { id } = await context.params;

  if (typeof body.name === "string") {
    const result = await adminRenameCategory(id, body.name);
    if (!result.ok) return jsonError(result.message, result.status);
    return NextResponse.json({
      categories: result.categories,
      foods: result.foods,
    });
  }

  if (typeof body.active === "boolean") {
    const result = await adminSetCategoryActive(id, body.active);
    if (!result.ok) return jsonError(result.message, result.status);
    return NextResponse.json({
      categories: result.categories,
      foods: result.foods,
    });
  }

  return jsonError("Provide name or active state", 400);
}
