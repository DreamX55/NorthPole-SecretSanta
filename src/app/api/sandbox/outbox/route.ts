import { NextResponse } from "next/server";
import { isSandboxMode, readSandboxDb } from "@/lib/sandbox/store";

export async function GET() {
  if (!isSandboxMode()) {
    return NextResponse.json(
      { error: "Sandbox outbox is only available in local sandbox mode." },
      { status: 403 }
    );
  }

  const db = readSandboxDb();
  return NextResponse.json({ emails: db.emails });
}
