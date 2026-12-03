import { NextResponse } from "next/server";
import { isSandboxMode, resetSandboxDb } from "@/lib/sandbox/store";

export async function POST() {
  if (!isSandboxMode()) {
    return NextResponse.json(
      { error: "Sandbox mode is disabled." },
      { status: 403 }
    );
  }

  resetSandboxDb();
  return NextResponse.json({ ok: true });
}
