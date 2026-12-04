import { NextResponse, type NextRequest } from "next/server";
import {
  getCurrentUser,
  startGroupSecretSanta,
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

  const appOrigin =
    process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;

  try {
    const result = await startGroupSecretSanta({
      groupId,
      hostId: user.id,
      appOrigin,
    });
    return NextResponse.json({
      ok: true,
      assignedCount: result.assignedCount,
      emailNotifications: result.emailNotifications,
    });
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
