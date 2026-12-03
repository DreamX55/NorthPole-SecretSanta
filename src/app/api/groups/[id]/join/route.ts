import { NextResponse, type NextRequest } from "next/server";
import {
  getCurrentUser,
  joinOrUpdateMember,
  StoreError,
} from "@/lib/data-store";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: groupId } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  let body: { displayName?: string; wishlistNote?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const displayName = (body.displayName ?? "").trim().slice(0, 60);
  const wishlistNote = (body.wishlistNote ?? "").trim().slice(0, 400);

  if (!displayName) {
    return NextResponse.json(
      { error: "Display name is required." },
      { status: 400 }
    );
  }

  try {
    const { member, created } = await joinOrUpdateMember({
      groupId,
      user,
      displayName,
      wishlistNote,
    });
    return NextResponse.json({ member }, { status: created ? 201 : 200 });
  } catch (err) {
    if (err instanceof StoreError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Could not save membership." }, { status: 500 });
  }
}
