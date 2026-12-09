import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import { requireAdmin } from "@/lib/server/admin-guard";
import {
  adminSetFoodActive,
  adminSetFoodAvailable,
  adminUpdateFood,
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
    const result = await adminUpdateFood(id, {
      name: body.name,
      description:
        typeof body.description === "string" ? body.description : "",
      price: typeof body.price === "number" ? body.price : Number(body.price),
      categoryId: typeof body.categoryId === "string" ? body.categoryId : "",
      popular: Boolean(body.popular),
      available: body.available !== false,
      imagePreview:
        typeof body.imagePreview === "string" ? body.imagePreview : undefined,
    });
    if (!result.ok) return jsonError(result.message, result.status);
    return NextResponse.json({
      categories: result.categories,
      foods: result.foods,
    });
  }

  if (typeof body.active === "boolean") {
    const result = await adminSetFoodActive(id, body.active);
    if (!result.ok) return jsonError(result.message, result.status);
    return NextResponse.json({
      categories: result.categories,
      foods: result.foods,
    });
  }

  if (typeof body.available === "boolean") {
    const result = await adminSetFoodAvailable(id, body.available);
    if (!result.ok) return jsonError(result.message, result.status);
    return NextResponse.json({
      categories: result.categories,
      foods: result.foods,
    });
  }

  return jsonError("Provide food fields, active, or available flag", 400);
}
