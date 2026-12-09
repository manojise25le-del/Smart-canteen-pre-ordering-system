import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import { verifyOrderPassToken } from "@/lib/server/order-token";
import { confirmUpiPayment, failUpiPayment } from "@/lib/server/store";

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonError("Request body must be valid JSON", 400);
  }

  const orderId = typeof body.orderId === "string" ? body.orderId : "";
  const outcome = body.outcome === "fail" ? "fail" : "success";
  const passToken = typeof body.passToken === "string" ? body.passToken : "";
  const transactionRef =
    typeof body.transactionRef === "string" ? body.transactionRef : undefined;

  if (!orderId) {
    return jsonError("Missing orderId", 400);
  }

  const fallbackOrder = passToken
    ? verifyOrderPassToken(passToken, orderId)
    : null;

  const result =
    outcome === "fail"
      ? await failUpiPayment(orderId, fallbackOrder)
      : await confirmUpiPayment(orderId, fallbackOrder, transactionRef);

  if (!result.ok) {
    return jsonError(result.message, result.status);
  }

  return NextResponse.json({ order: result.order });
}
