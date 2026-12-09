import { getDatabaseHealth } from "@/lib/server/store";

export async function GET() {
  const health = await getDatabaseHealth();
  return Response.json({
    status: "ok",
    service: "arsh-foods",
    ...health,
    time: new Date().toISOString(),
  });
}
