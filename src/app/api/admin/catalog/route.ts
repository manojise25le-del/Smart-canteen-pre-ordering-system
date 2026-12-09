import { NextResponse } from "next/server";
import { requireAdmin } from "@/lib/server/admin-guard";
import { getAdminCatalog } from "@/lib/server/store";

export async function GET() {
  const guard = await requireAdmin();
  if (!guard.ok) return guard.response;

  const data = await getAdminCatalog();
  return NextResponse.json(data);
}
