import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import { getPenaltyTotal } from "@/lib/mock-penalties";
import { readSessionFromCookies } from "@/lib/server/auth";
import {
  getUnpaidPenaltiesForUser,
  payUserPenaltiesByUpi,
} from "@/lib/server/store";

export async function GET() {
  const session = await readSessionFromCookies();
  const penalties = await getUnpaidPenaltiesForUser(session?.uid ?? null);
  return NextResponse.json({
    penalties,
    total: getPenaltyTotal(penalties),
    blocked: penalties.length > 0,
  });
}

export async function POST(request: Request) {
  const session = await readSessionFromCookies();
  if (!session) {
    return jsonError("Please sign in to pay penalties", 401);
  }

  let body: Record<string, unknown> = {};
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    // empty body defaults to UPI success
  }

  if (body.outcome === "fail") {
    return jsonError(
      "The UPI payment did not go through. Please try again.",
      402,
    );
  }

  const result = await payUserPenaltiesByUpi(session.uid);
  const remaining = await getUnpaidPenaltiesForUser(session.uid);
  return NextResponse.json({
    settledCount: result.settledCount,
    penalties: remaining,
    total: getPenaltyTotal(remaining),
    blocked: remaining.length > 0,
  });
}
