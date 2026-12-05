import test from "node:test";
import assert from "node:assert/strict";
import {
  normalizeWishlistUrl,
  parseWishlistNote,
  serializeWishlistItems,
  validateWishlistDraft,
} from "./wishlist.ts";

test("validateWishlistDraft requires item name, especially when a link is entered", () => {
  assert.throws(
    () => validateWishlistDraft("", "https://amazon.in/dp/B0123"),
    /enter an item name as well before adding this link/i
  );
  assert.throws(
    () => validateWishlistDraft("   ", ""),
    /enter an item name/i
  );

  const validNoLink = validateWishlistDraft("Pour-over coffee", "");
  assert.deepEqual(validNoLink, { name: "Pour-over coffee" });

  const validWithLink = validateWishlistDraft(
    "Ceramic mug",
    "amazon.in/dp/B0123"
  );
  assert.equal(validWithLink.name, "Ceramic mug");
  assert.equal(validWithLink.url, "https://amazon.in/dp/B0123");
});

test("normalizeWishlistUrl blocks javascript and data URIs", () => {
  assert.throws(
    () => normalizeWishlistUrl("javascript:alert(1)"),
    /Only http:\/\/ and https:\/\//
  );
  assert.throws(
    () => normalizeWishlistUrl("data:text/html,<script>alert(1)</script>"),
    /Only http:\/\/ and https:\/\//
  );
  assert.throws(() => normalizeWishlistUrl("notadomain"), /valid website domain/);
});

test("parseWishlistNote supports both legacy plain text and structured v1 items", () => {
  assert.deepEqual(parseWishlistNote(""), []);
  assert.deepEqual(parseWishlistNote("Scented candles and dark chocolate"), [
    { id: "legacy-0", name: "Scented candles and dark chocolate" },
  ]);

  const serialized = serializeWishlistItems([
    { id: "1", name: "Wireless Mouse", url: "https://amazon.in/mouse" },
    { id: "2", name: "Wool Socks" },
  ]);
  const parsed = parseWishlistNote(serialized);
  assert.deepEqual(parsed, [
    { id: "1", name: "Wireless Mouse", url: "https://amazon.in/mouse" },
    { id: "2", name: "Wool Socks" },
  ]);
});
