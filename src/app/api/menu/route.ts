import { jsonError } from "@/lib/api";
import { getPublicMenu } from "@/lib/server/store";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");
  const query = (searchParams.get("q") ?? "").trim().toLowerCase();
  const includeInactive = searchParams.get("includeInactive") === "1";

  const { foods: allFoods, categories } = await getPublicMenu({
    includeInactive,
  });

  if (
    category !== null &&
    !categories.some((c) => c.toLowerCase() === category.toLowerCase())
  ) {
    return jsonError("Unknown category", 400);
  }
  if (query.length > 60) {
    return jsonError("Search text is too long", 400);
  }

  const foods = allFoods.filter((food) => {
    const matchesCategory =
      category === null ||
      food.category.toLowerCase() === category.toLowerCase();
    const matchesSearch =
      query === "" ||
      food.name.toLowerCase().includes(query) ||
      food.description.toLowerCase().includes(query);
    return matchesCategory && matchesSearch;
  });

  return Response.json({ count: foods.length, foods, categories });
}
