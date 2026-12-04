import { NextResponse, type NextRequest } from "next/server";
import {
  deleteGroupByHost,
  getCurrentUser,
  StoreError,
} from "@/lib/data-store";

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
    await deleteGroupByHost({
      groupId,
      hostId: user.id,
    });
    return NextResponse.json({ ok: true });
  } catch (err) {
    if (err instanceof StoreError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Could not delete group." },
      { status: 500 }
    );
  }
}
