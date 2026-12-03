import { NextResponse, type NextRequest } from "next/server";
import {
  getCurrentUser,
  startGroupSecretSanta,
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
    const assignedCount = await startGroupSecretSanta({
      groupId,
      hostId: user.id,
    });
    return NextResponse.json({ ok: true, assignedCount });
  } catch (err) {
    if (err instanceof StoreError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Could not start Secret Santa." },
      { status: 500 }
    );
  }
}
