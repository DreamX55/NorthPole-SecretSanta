import test from "node:test";
import assert from "node:assert/strict";
import {
  getEffectiveWishlistDeadline,
  isWishlistLocked,
  subtractDaysFromIsoDate,
} from "./wishlist-deadline.ts";

test("subtractDaysFromIsoDate handles month boundaries accurately", () => {
  assert.equal(subtractDaysFromIsoDate("2026-12-25", 7), "2026-12-18");
  assert.equal(subtractDaysFromIsoDate("2026-01-03", 7), "2025-12-27");
  assert.equal(subtractDaysFromIsoDate("bad-date", 7), null);
});

test("getEffectiveWishlistDeadline prefers explicit deadline and falls back to 7 days before exchange", () => {
  assert.equal(
    getEffectiveWishlistDeadline("2026-12-25", "2026-12-15"),
    "2026-12-15"
  );
  assert.equal(
    getEffectiveWishlistDeadline("2026-12-25", null),
    "2026-12-18"
  );
  assert.equal(getEffectiveWishlistDeadline(null, null), null);
});

test("isWishlistLocked only locks started rooms strictly after the deadline day", () => {
  const onDeadline = new Date("2026-12-18T18:00:00Z");
  const afterDeadline = new Date("2026-12-19T00:05:00Z");

  assert.deepEqual(
    isWishlistLocked("lobby", "2026-12-25", "2026-12-10", afterDeadline),
    { locked: false, deadline: "2026-12-10" }
  );
  assert.deepEqual(
    isWishlistLocked("started", "2026-12-25", null, onDeadline),
    { locked: false, deadline: "2026-12-18" }
  );
  assert.deepEqual(
    isWishlistLocked("started", "2026-12-25", null, afterDeadline),
    { locked: true, deadline: "2026-12-18" }
  );
  assert.deepEqual(
    isWishlistLocked("started", null, null, afterDeadline),
    { locked: false, deadline: null }
  );
});
