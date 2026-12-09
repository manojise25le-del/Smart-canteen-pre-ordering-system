import type { Order, OrderItem, OrderStatus, PaymentMethodType, PaymentStatus } from "@/types/order";
import { getFoodById } from "@/lib/mock-data";
import { createHmac, timingSafeEqual } from "node:crypto";

function getOrderTokenSecret(): string {
  return (
    process.env.AUTH_SECRET ||
    process.env.NEXTAUTH_SECRET ||
    "smart-canteen-local-dev-secret-change-in-prod"
  );
}

interface CompactOrderPayload {
  i: string;
  n: string;
  cn?: string;
  cp?: string;
  ce?: string;
  pd: string;
  pt: string;
  nt?: string;
  os: OrderStatus;
  ps: PaymentStatus;
  pm: PaymentMethodType;
  pr?: string;
  pa: string;
  pda?: string;
  it: [string, string, number, number][];
}

function hmacDigest(body: string): string {
  return createHmac("sha256", getOrderTokenSecret())
    .update(body)
    .digest("base64url")
    .slice(0, 22);
}

export function signOrderPassToken(order: Order): string {
  const payload: CompactOrderPayload = {
    i: order.id,
    n: order.orderNumber,
    ...(order.customerName ? { cn: order.customerName } : {}),
    ...(order.customerPhone ? { cp: order.customerPhone } : {}),
    ...(order.customerEmployeeId ? { ce: order.customerEmployeeId } : {}),
    pd: order.pickupDate,
    pt: order.pickupTime,
    ...(order.notes ? { nt: order.notes } : {}),
    os: order.orderStatus,
    ps: order.paymentStatus,
    pm: order.paymentMethod,
    ...(order.paymentReferenceId ? { pr: order.paymentReferenceId } : {}),
    pa: order.placedAt,
    ...(order.paidAt ? { pda: order.paidAt } : {}),
    it: order.items.map((item) => [
      item.foodId,
      item.name,
      item.unitPrice,
      item.quantity,
    ]),
  };
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  return `${body}.${hmacDigest(body)}`;
}

export function verifyOrderPassToken(
  token: string | null | undefined,
  expectedId?: string,
): Order | null {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  if (!body || !sig) return null;

  const expectedSig = hmacDigest(body);
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(
      Buffer.from(body, "base64url").toString("utf8"),
    ) as CompactOrderPayload;
    if (!parsed.i || !parsed.n || !Array.isArray(parsed.it)) return null;
    if (expectedId && parsed.i !== expectedId) return null;

    const numSuffix = parsed.n.replace(/\D/g, "") || parsed.i;
    const items: OrderItem[] = parsed.it.map(([foodId, name, unitPrice, quantity], idx) => ({
      id: `oi-${numSuffix}-${idx + 1}`,
      foodId,
      name,
      unitPrice,
      quantity,
      imageUrl: getFoodById(foodId)?.imagePreview,
    }));

    return {
      id: parsed.i,
      orderNumber: parsed.n,
      customerName: parsed.cn,
      customerPhone: parsed.cp,
      customerEmployeeId: parsed.ce,
      items,
      pickupDate: parsed.pd,
      pickupTime: parsed.pt,
      notes: parsed.nt ?? "",
      orderStatus: parsed.os,
      paymentStatus: parsed.ps,
      paymentMethod: parsed.pm,
      paymentReferenceId: parsed.pr,
      placedAt: parsed.pa,
      paidAt: parsed.pda,
      passToken: token,
    };
  } catch {
    return null;
  }
}
