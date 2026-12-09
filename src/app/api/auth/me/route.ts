import { NextResponse } from "next/server";
import { readSessionFromCookies } from "@/lib/server/auth";
import { findPublicUserById } from "@/lib/server/store";

export async function GET() {
  const session = await readSessionFromCookies();
  if (!session) {
    return NextResponse.json({ user: null });
  }
  const user = await findPublicUserById(session.uid);
  return NextResponse.json({ user });
}
