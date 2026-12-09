import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import { readGuestOrderIds, readSessionFromCookies } from "@/lib/server/auth";
import { cancelOrderByCustomer, getOrderById } from "@/lib/server/store";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const order = await getOrderById(id);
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

  const result = await cancelOrderByCustomer(
    id,
    session?.uid ?? null,
    guestOrderIds,
  );
  if (!result.ok) {
    return jsonError(result.message, result.status);
  }

  return NextResponse.json({ order: result.order });
}
