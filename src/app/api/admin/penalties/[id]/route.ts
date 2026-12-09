import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import { requireAdmin } from "@/lib/server/admin-guard";
import { adminResolvePenalty } from "@/lib/server/store";

export async function POST(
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

  const action = body.action;
  if (action !== "mark_paid" && action !== "waive") {
    return jsonError("Action must be mark_paid or waive", 400);
  }

  const { id } = await context.params;
  const result = await adminResolvePenalty(id, action);
  if (!result.ok) return jsonError(result.message, result.status);

  return NextResponse.json({ penalties: result.penalties });
}
