export interface WishlistItem {
  id: string;
  name: string;
  url?: string;
}

const MAX_ITEMS = 15;
const MAX_NAME_LENGTH = 120;
const MAX_URL_LENGTH = 500;

export function normalizeWishlistUrl(rawUrl: string): string | undefined {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return undefined;
  }

  const withProtocol = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)
    ? trimmed
    : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(withProtocol);
  } catch {
    throw new Error("Enter a valid website link (for example, https://amazon.in/...).");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new Error("Only http:// and https:// website links are allowed.");
  }

  if (!parsed.hostname || !parsed.hostname.includes(".")) {
    throw new Error("Enter a valid website domain (for example, amazon.in).");
  }

  return parsed.toString().slice(0, MAX_URL_LENGTH);
}

export function validateWishlistDraft(
  rawName: string,
  rawUrl: string
): { name: string; url?: string } {
  const name = rawName.trim().slice(0, MAX_NAME_LENGTH);
  const urlTrimmed = rawUrl.trim();

  if (!name && urlTrimmed) {
    throw new Error(
      "Please enter an item name as well before adding this link to your wishlist."
    );
  }

  if (!name) {
    throw new Error("Please enter an item name to add to your wishlist.");
  }

  const url = normalizeWishlistUrl(urlTrimmed);
  return url ? { name, url } : { name };
}

export function parseWishlistNote(raw: string | null | undefined): WishlistItem[] {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) {
    return [];
  }

  if (trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed) as {
        v?: unknown;
        items?: Array<{ id?: unknown; name?: unknown; url?: unknown }>;
      };
      if (parsed && parsed.v === 1 && Array.isArray(parsed.items)) {
        const items: WishlistItem[] = [];
        for (let i = 0; i < parsed.items.length && items.length < MAX_ITEMS; i++) {
          const entry = parsed.items[i];
          const name =
            typeof entry?.name === "string"
              ? entry.name.trim().slice(0, MAX_NAME_LENGTH)
              : "";
          if (!name) continue;

          let safeUrl: string | undefined;
          if (typeof entry?.url === "string" && entry.url.trim()) {
            try {
              safeUrl = normalizeWishlistUrl(entry.url);
            } catch {
              safeUrl = undefined;
            }
          }

          items.push({
            id:
              typeof entry?.id === "string" && entry.id.trim()
                ? entry.id.trim().slice(0, 64)
                : `item-${i}`,
            name,
            ...(safeUrl ? { url: safeUrl } : {}),
          });
        }
        return items;
      }
    } catch {
      // Fall through to legacy plain-text handling
    }
  }

  return [{ id: "legacy-0", name: trimmed }];
}

export function serializeWishlistItems(items: readonly WishlistItem[]): string {
  const cleaned = items
    .slice(0, MAX_ITEMS)
    .map((item, idx) => {
      const name = item.name.trim().slice(0, MAX_NAME_LENGTH);
      if (!name) return null;
      let safeUrl: string | undefined;
      if (item.url && item.url.trim()) {
        try {
          safeUrl = normalizeWishlistUrl(item.url);
        } catch {
          safeUrl = undefined;
        }
      }
      return {
        id: item.id || `item-${idx}`,
        name,
        ...(safeUrl ? { url: safeUrl } : {}),
      };
    })
    .filter((entry): entry is WishlistItem => entry !== null);

  if (cleaned.length === 0) {
    return "";
  }

  return JSON.stringify({ v: 1, items: cleaned });
}
