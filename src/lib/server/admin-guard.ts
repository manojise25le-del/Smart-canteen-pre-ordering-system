import { jsonError } from "@/lib/api";
import { readSessionFromCookies } from "@/lib/server/auth";
import { findPublicUserById } from "@/lib/server/store";
import type { PublicUser } from "@/types/auth";

export async function requireAdmin(): Promise<
  { ok: true; user: PublicUser } | { ok: false; response: Response }
> {
  const session = await readSessionFromCookies();
  if (!session) {
    return { ok: false, response: jsonError("Please sign in as canteen staff", 401) };
  }
  const user = await findPublicUserById(session.uid);
  if (!user || user.role !== "ADMIN") {
    return {
      ok: false,
      response: jsonError("Canteen staff access required", 403),
    };
  }
  return { ok: true, user };
}
