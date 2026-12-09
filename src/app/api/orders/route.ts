import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import {
  guestOrdersCookieOptions,
  readGuestOrderIds,
  readSessionFromCookies,
} from "@/lib/server/auth";
import { createOrder, getOrdersForViewer } from "@/lib/server/store";
import type { PaymentMethodType } from "@/types/order";

export async function GET() {
  const session = await readSessionFromCookies();
  const guestOrderIds = await readGuestOrderIds();
  const orders = await getOrdersForViewer(session?.uid ?? null, guestOrderIds);
  return NextResponse.json({ orders });
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonError("Request body must be valid JSON", 400);
  }

  const session = await readSessionFromCookies();
  const guestOrderIds = await readGuestOrderIds();

  const paymentMethod =
    body.paymentMethod === "COUNTER" || body.paymentMethod === "UPI"
      ? (body.paymentMethod as PaymentMethodType)
      : ("UPI" as PaymentMethodType);

  const result = await createOrder({
    userId: session?.uid ?? null,
    items: body.items,
    checkout: {
      fullName: typeof body.fullName === "string" ? body.fullName : "",
      phone: typeof body.phone === "string" ? body.phone : "",
      employeeId: typeof body.employeeId === "string" ? body.employeeId : "",
      pickupDate: typeof body.pickupDate === "string" ? body.pickupDate : "",
      pickupTime: typeof body.pickupTime === "string" ? body.pickupTime : "",
      notes: typeof body.notes === "string" ? body.notes : "",
      paymentMethod,
    },
  });

  if (!result.ok) {
    return NextResponse.json(
      { error: result.message, fieldErrors: result.fieldErrors },
      { status: result.status },
    );
  }

  const response = NextResponse.json({ order: result.order }, { status: 201 });
  if (!session) {
    const nextIds = [
      result.order.id,
      ...guestOrderIds.filter((id) => id !== result.order.id),
    ];
    response.cookies.set(guestOrdersCookieOptions(nextIds));
  }
  return response;
}
