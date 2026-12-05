import { NextResponse, type NextRequest } from "next/server";
import {
  getCurrentUser,
  joinOrUpdateMember,
  leaveGroupInLobby,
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
  const wishlistNote = (body.wishlistNote ?? "").trim().slice(0, 4000);

  if (!displayName) {
    return NextResponse.json(
      { error: "Display name is required." },
      { status: 400 }
    );
  }

  const appOrigin =
    process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;

  try {
    const { member, created, wishlistNotified } = await joinOrUpdateMember({
      groupId,
      user,
      displayName,
      wishlistNote,
      appOrigin,
    });
    return NextResponse.json(
      { member, wishlistNotified },
      { status: created ? 201 : 200 }
    );
  } catch (err) {
    if (err instanceof StoreError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Could not save membership." }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: groupId } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  try {
    await leaveGroupInLobby({
      groupId,
      userId: user.id,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof StoreError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Could not leave group." },
      { status: 500 }
    );
  }
}
