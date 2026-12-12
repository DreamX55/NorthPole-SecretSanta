import { NextResponse, type NextRequest } from "next/server";
import {
  deleteGroupByHost,
  getCurrentUser,
  StoreError,
  updateGroupDetailsByHost,
} from "@/lib/data-store";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: groupId } = await context.params;
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  let body: {
    budget?: string;
    exchangeDate?: string | null;
    wishlistDeadline?: string | null;
    description?: string;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const exchangeDate = body.exchangeDate ? body.exchangeDate.trim() : null;
  if (exchangeDate && !/^\d{4}-\d{2}-\d{2}$/.test(exchangeDate)) {
    return NextResponse.json(
      { error: "Exchange date must use YYYY-MM-DD format." },
      { status: 400 }
    );
  }

  const wishlistDeadline =
    body.wishlistDeadline === undefined
      ? undefined
      : body.wishlistDeadline
        ? body.wishlistDeadline.trim()
        : null;
  if (wishlistDeadline && !/^\d{4}-\d{2}-\d{2}$/.test(wishlistDeadline)) {
    return NextResponse.json(
      { error: "Wishlist deadline must use YYYY-MM-DD format." },
      { status: 400 }
    );
  }

  const appOrigin =
    process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;

  try {
    const result = await updateGroupDetailsByHost({
      groupId,
      hostId: user.id,
      budget: body.budget ?? "",
      exchangeDate,
      wishlistDeadline,
      description: body.description,
      appOrigin,
    });
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    if (err instanceof StoreError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json(
      { error: "Could not update room details." },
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

  const appOrigin =
    process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;

  try {
    const emailNotifications = await deleteGroupByHost({
      groupId,
      hostId: user.id,
      appOrigin,
    });
    return NextResponse.json({ ok: true, emailNotifications });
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
