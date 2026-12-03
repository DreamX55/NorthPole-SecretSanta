import { NextResponse } from "next/server";
import { isSandboxMode, SANDBOX_COOKIE_NAME } from "@/lib/sandbox/store";

export async function POST() {
  if (!isSandboxMode()) {
    return NextResponse.json(
      { error: "Sandbox authentication is disabled." },
      { status: 403 }
    );
  }

  const response = NextResponse.json({ ok: true });
  response.cookies.delete(SANDBOX_COOKIE_NAME);
  return response;
}
