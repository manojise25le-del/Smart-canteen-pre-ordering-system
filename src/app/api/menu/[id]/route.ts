import { jsonError } from "@/lib/api";
import { getPublicFoodById } from "@/lib/server/store";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const food = await getPublicFoodById(id);

  if (!food) {
    return jsonError("Food item not found", 404);
  }

  return Response.json({ food });
}
