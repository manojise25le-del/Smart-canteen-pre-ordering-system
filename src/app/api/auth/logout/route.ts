import { NextResponse } from "next/server";
import { sessionCookieOptions } from "@/lib/server/auth";

export async function POST() {
  const response = NextResponse.json({ ok: true });
  response.cookies.set({ ...sessionCookieOptions(0), value: "" });
  return response;
}
