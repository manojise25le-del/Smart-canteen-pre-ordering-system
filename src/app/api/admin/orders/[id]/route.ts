import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import { requireAdmin } from "@/lib/server/admin-guard";
import {
  adminChangeOrderStatus,
  adminMarkOrderCounterPaid,
  adminVerifyUpiPayment,
} from "@/lib/server/store";
import { ORDER_STATUSES } from "@/types/order";
import type { OrderStatus } from "@/types/order";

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

  if (body.action === "mark_counter_paid") {
    const result = await adminMarkOrderCounterPaid(id);
    if (!result.ok) return jsonError(result.message, result.status);
    return NextResponse.json({
      orders: result.orders,
      penalties: result.penalties,
    });
  }

  if (body.action === "verify_upi_payment") {
    const ref =
      typeof body.transactionRef === "string" ? body.transactionRef : undefined;
    const result = await adminVerifyUpiPayment(id, ref);
    if (!result.ok) return jsonError(result.message, result.status);
    return NextResponse.json({
      orders: result.orders,
      penalties: result.penalties,
    });
  }

  if (
    typeof body.orderStatus === "string" &&
    ORDER_STATUSES.includes(body.orderStatus as OrderStatus)
  ) {
    const result = await adminChangeOrderStatus(
      id,
      body.orderStatus as OrderStatus,
    );
    if (!result.ok) return jsonError(result.message, result.status);
    return NextResponse.json({
      orders: result.orders,
      penalties: result.penalties,
    });
  }

  return jsonError("Provide a valid orderStatus or action", 400);
}
