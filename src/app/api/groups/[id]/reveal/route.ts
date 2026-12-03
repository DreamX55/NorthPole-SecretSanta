import { NextResponse, type NextRequest } from "next/server";
import {
  getCurrentUser,
  markMatchRevealed,
  StoreError,
} from "@/lib/data-store";

export async function POST(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: groupId } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    const revealedAt = await markMatchRevealed({
      groupId,
      userId: user.id,
    });
    return NextResponse.json({ revealedAt });
  } catch (err) {
    if (err instanceof StoreError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Could not record match reveal." },
      { status: 500 }
    );
  }
}
