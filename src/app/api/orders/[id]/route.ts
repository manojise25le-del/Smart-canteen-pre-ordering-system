import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import { readGuestOrderIds, readSessionFromCookies } from "@/lib/server/auth";
import { verifyOrderPassToken } from "@/lib/server/order-token";
import {
  cancelOrderByCustomer,
  ensureOrderPersisted,
  getOrderById,
} from "@/lib/server/store";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  let order = await getOrderById(id);

  if (!order) {
    const { searchParams } = new URL(request.url);
    const token = searchParams.get("p");
    const fallback = verifyOrderPassToken(token, id);
    if (fallback) {
      order = await ensureOrderPersisted(fallback);
    }
  }

  if (!order) {
    return jsonError("Order not found", 404);
  }
  return NextResponse.json({ order });
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonError("Request body must be valid JSON", 400);
  }

  if (body.action !== "cancel") {
    return jsonError("Unsupported action", 400);
  }

  const { id } = await context.params;
  const session = await readSessionFromCookies();
  const guestOrderIds = await readGuestOrderIds();
  const fallback =
    typeof body.passToken === "string"
      ? verifyOrderPassToken(body.passToken, id)
      : null;

  const result = await cancelOrderByCustomer(
    id,
    session?.uid ?? null,
    guestOrderIds,
    fallback,
  );
  if (!result.ok) {
    return jsonError(result.message, result.status);
  }

  return NextResponse.json({ order: result.order });
}
