import { NextResponse, type NextRequest } from "next/server";
import {
  addGroupExclusion,
  deleteGroupExclusion,
  getCurrentUser,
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

  let body: { giverId?: string; blockedReceiverId?: string; mutual?: boolean };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  try {
    const exclusions = await addGroupExclusion({
      groupId,
      hostId: user.id,
      giverId: body.giverId ?? "",
      blockedReceiverId: body.blockedReceiverId ?? "",
      mutual: body.mutual !== false,
    });
    return NextResponse.json({ exclusions }, { status: 201 });
  } catch (err) {
    if (err instanceof StoreError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Could not add exclusion rule." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: groupId } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const exclusionId = searchParams.get("exclusionId");
  const removeMirror = searchParams.get("mutual") === "true";

  if (!exclusionId) {
    return NextResponse.json({ error: "Missing exclusionId parameter." }, { status: 400 });
  }

  try {
    await deleteGroupExclusion({
      groupId,
      hostId: user.id,
      exclusionId,
      removeMirror,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof StoreError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Could not remove exclusion rule." },
      { status: 500 }
    );
  }
}
