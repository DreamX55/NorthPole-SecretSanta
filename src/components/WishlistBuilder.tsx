"use client";

import { useRef, useState } from "react";
import { ExternalLink, Plus, Trash2 } from "lucide-react";
import {
  parseWishlistNote,
  serializeWishlistItems,
  validateWishlistDraft,
  type WishlistItem,
} from "@/lib/wishlist";

interface WishlistBuilderProps {
  initialRawWishlist: string;
  onSaveSerialized: (serializedWishlist: string) => Promise<void>;
  disabled?: boolean;
}

export function WishlistBuilder({
  initialRawWishlist,
  onSaveSerialized,
  disabled = false,
}: WishlistBuilderProps) {
  const [items, setItems] = useState<WishlistItem[]>(() =>
    parseWishlistNote(initialRawWishlist)
  );
  const [itemName, setItemName] = useState("");
  const [itemUrl, setItemUrl] = useState("");
  const [draftError, setDraftError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const nameInputRef = useRef<HTMLInputElement>(null);

  async function persistItems(nextItems: WishlistItem[]) {
    setBusy(true);
    try {
      await onSaveSerialized(serializeWishlistItems(nextItems));
    } finally {
      setBusy(false);
    }
  }

  async function handleAddItem() {
    if (items.length >= 15) {
      setDraftError("You can add up to 15 wishlist items.");
      return;
    }

    let validated: { name: string; url?: string };
    try {
      validated = validateWishlistDraft(itemName, itemUrl);
    } catch (err) {
      setDraftError(
        err instanceof Error ? err.message : "Enter an item name to add."
      );
      nameInputRef.current?.focus();
      return;
    }

    const newItem: WishlistItem = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: validated.name,
      ...(validated.url ? { url: validated.url } : {}),
    };

    const nextItems = [...items, newItem];
    setItems(nextItems);
    setItemName("");
    setItemUrl("");
    setDraftError(null);

    await persistItems(nextItems);
  }

  async function handleRemoveItem(id: string) {
    const nextItems = items.filter((item) => item.id !== id);
    setItems(nextItems);
    setDraftError(null);
    await persistItems(nextItems);
  }

  return (
    <div className="space-y-4">
      <div>
        <p className="text-sm font-semibold text-amber-100">
          Wishlist Items ({items.length})
        </p>
        <p className="mt-0.5 text-xs text-amber-100/70">
          Add gift ideas with an optional website or product link.
        </p>
      </div>

      {items.length > 0 ? (
        <ul className="space-y-2">
          {items.map((item) => (
            <li
              key={item.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-amber-300/20 bg-[#0a2118] px-3.5 py-2.5"
            >
              <div className="min-w-0 flex-1">
                <p className="break-words text-sm font-medium text-[#fcf9f2]">
                  {item.name}
                </p>
                {item.url && (
                  <a
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-0.5 inline-flex max-w-full items-center gap-1 truncate text-xs font-semibold text-amber-300 underline underline-offset-2 hover:text-amber-200"
                  >
                    <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.url}</span>
                  </a>
                )}
              </div>

              <button
                type="button"
                disabled={disabled || busy}
                onClick={() => handleRemoveItem(item.id)}
                aria-label={`Remove ${item.name} from wishlist`}
                className="inline-flex min-h-10 min-w-10 shrink-0 items-center justify-center rounded-lg text-red-300 transition-colors hover:bg-red-950/70 disabled:opacity-50"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="rounded-xl border border-dashed border-amber-300/25 bg-[#0a2118]/60 px-3.5 py-3 text-xs text-amber-100/65">
          No items added yet. Add your first gift idea below.
        </p>
      )}

      <div className="space-y-3 rounded-2xl border border-amber-300/20 bg-[#0a2118]/80 p-3.5">
        <div>
          <label
            htmlFor="wishlist-item-name"
            className="block text-xs font-semibold text-amber-100"
          >
            Item Name <span aria-hidden="true">*</span>
          </label>
          <input
            ref={nameInputRef}
            id="wishlist-item-name"
            type="text"
            maxLength={120}
            value={itemName}
            onChange={(e) => {
              setItemName(e.target.value);
              if (draftError) setDraftError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                e.preventDefault();
                handleAddItem();
              }
            }}
            aria-invalid={draftError ? "true" : undefined}
            aria-describedby={draftError ? "wishlist-draft-error" : undefined}
            placeholder="e.g. Pour-over coffee dripper"
            className="mt-1 min-h-12 w-full rounded-xl border border-amber-300/30 bg-[#102e22] px-3.5 py-2 text-sm text-[#fcf9f2] placeholder:text-amber-100/40"
          />
        </div>

        <div>
          <label
            htmlFor="wishlist-item-url"
            className="block text-xs font-semibold text-amber-100"
          >
            Website or Product Link (Optional)
          </label>
          <input
            id="wishlist-item-url"
            type="url"
            inputMode="url"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={500}
            value={itemUrl}
            onChange={(e) => {
              setItemUrl(e.target.value);
              if (draftError) setDraftError(null);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                e.preventDefault();
                handleAddItem();
              }
            }}
            placeholder="https://amazon.in/..."
            className="mt-1 min-h-12 w-full rounded-xl border border-amber-300/30 bg-[#102e22] px-3.5 py-2 text-sm text-[#fcf9f2] placeholder:text-amber-100/40"
          />
        </div>

        {draftError && (
          <p
            id="wishlist-draft-error"
            role="alert"
            className="rounded-xl border border-red-400/45 bg-red-950/75 px-3 py-2 text-xs font-medium text-red-100"
          >
            {draftError}
          </p>
        )}

        <button
          type="button"
          disabled={disabled || busy}
          onClick={handleAddItem}
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-amber-300/40 bg-[#173f2f] px-4 py-2.5 text-sm font-bold text-amber-100 transition-colors hover:bg-[#1f533e] disabled:opacity-60"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span>{busy ? "Saving Item…" : "Add Item to Wishlist"}</span>
        </button>
      </div>
    </div>
  );
}
