import { NextResponse, type NextRequest } from "next/server";
import {
  createGroupForUser,
  getCurrentUser,
  StoreError,
} from "@/lib/data-store";

export async function POST(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Authentication required." }, { status: 401 });
  }

  let body: {
    name?: string;
    description?: string;
    budget?: string;
    exchangeDate?: string;
    wishlistDeadline?: string;
    hostDisplayName?: string;
    hostWishlist?: string;
  };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
  }

  const name = (body.name ?? "").trim();
  if (name.length < 2 || name.length > 80) {
    return NextResponse.json(
      { error: "Group name must be between 2 and 80 characters." },
      { status: 400 }
    );
  }

  const hostDisplayName = (body.hostDisplayName ?? user.fullName)
    .trim()
    .slice(0, 60);

  if (!hostDisplayName) {
    return NextResponse.json(
      { error: "Please provide your display name." },
      { status: 400 }
    );
  }

  const wishlistDeadline = body.wishlistDeadline
    ? body.wishlistDeadline.trim()
    : undefined;
  if (wishlistDeadline && !/^\d{4}-\d{2}-\d{2}$/.test(wishlistDeadline)) {
    return NextResponse.json(
      { error: "Wishlist deadline must use YYYY-MM-DD format." },
      { status: 400 }
    );
  }

  const appOrigin =
    process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;

  try {
    const group = await createGroupForUser({
      user,
      name,
      description: body.description,
      budget: body.budget,
      exchangeDate: body.exchangeDate,
      wishlistDeadline,
      hostDisplayName,
      hostWishlist: body.hostWishlist,
      appOrigin,
    });
    return NextResponse.json({ group }, { status: 201 });
  } catch (err) {
    if (err instanceof StoreError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    return NextResponse.json({ error: "Could not create group." }, { status: 500 });
  }
}
