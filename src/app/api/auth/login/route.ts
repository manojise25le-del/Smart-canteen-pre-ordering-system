import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import { sessionCookieOptions, signSessionToken } from "@/lib/server/auth";
import { authenticateUser } from "@/lib/server/store";
import { validateLogin } from "@/lib/validations/auth";
import type { UserRole } from "@/types/auth";

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonError("Request body must be valid JSON", 400);
  }

  const email = typeof body.email === "string" ? body.email : "";
  const password = typeof body.password === "string" ? body.password : "";
  const portal = body.portal === "admin" ? "admin" : "user";

  const errors = validateLogin({ email, password });
  const firstError = Object.values(errors)[0];
  if (firstError) {
    return jsonError(firstError, 422);
  }

  const requiredRole: UserRole | undefined =
    portal === "admin" ? "ADMIN" : undefined;
  const auth = await authenticateUser(email, password, requiredRole);
  if (!auth.ok) {
    return jsonError(auth.message, auth.status);
  }

  const token = signSessionToken(auth.user);
  const response = NextResponse.json({ user: auth.user });
  response.cookies.set({ ...sessionCookieOptions(), value: token });
  return response;
}
