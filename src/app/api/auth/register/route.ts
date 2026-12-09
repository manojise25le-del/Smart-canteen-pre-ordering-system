import { NextResponse } from "next/server";
import { jsonError } from "@/lib/api";
import { sessionCookieOptions, signSessionToken } from "@/lib/server/auth";
import { registerNewUser } from "@/lib/server/store";
import { validateRegister } from "@/lib/validations/auth";

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return jsonError("Request body must be valid JSON", 400);
  }

  const values = {
    fullName: typeof body.fullName === "string" ? body.fullName : "",
    email: typeof body.email === "string" ? body.email : "",
    phone: typeof body.phone === "string" ? body.phone : "",
    employeeId: typeof body.employeeId === "string" ? body.employeeId : "",
    password: typeof body.password === "string" ? body.password : "",
    confirmPassword:
      typeof body.confirmPassword === "string" ? body.confirmPassword : "",
  };

  const errors = validateRegister(values);
  const firstError = Object.values(errors)[0];
  if (firstError) {
    return NextResponse.json(
      { error: firstError, fieldErrors: errors },
      { status: 422 },
    );
  }

  const created = await registerNewUser(values);
  if (!created.ok) {
    return jsonError(created.message, created.status);
  }

  const token = signSessionToken(created.user);
  const response = NextResponse.json({ user: created.user }, { status: 201 });
  response.cookies.set({ ...sessionCookieOptions(), value: token });
  return response;
}
