import { NextResponse, type NextRequest } from "next/server";
import {
  isSandboxMode,
  SANDBOX_COOKIE_NAME,
  upsertSandboxUser,
} from "@/lib/sandbox/store";

export async function POST(request: NextRequest) {
  if (!isSandboxMode()) {
    return NextResponse.json(
      { error: "Sandbox authentication is disabled." },
      { status: 403 }
    );
  }

  let body: { email?: string; fullName?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const email = (body.email ?? "").trim().toLowerCase();
  if (!email || !email.includes("@")) {
    return NextResponse.json(
      { error: "Enter a valid dummy email address (for example, friend1@gmail.com)." },
      { status: 400 }
    );
  }

  const profile = upsertSandboxUser(email, body.fullName);
  const response = NextResponse.json({ user: profile });
  response.cookies.set(SANDBOX_COOKIE_NAME, profile.id, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });

  return response;
}
