"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Gift } from "lucide-react";

interface JoinGroupFormProps {
  groupId: string;
  defaultDisplayName: string;
  defaultWishlist: string;
  alreadyMember: boolean;
}

export function JoinGroupForm({
  groupId,
  defaultDisplayName,
  defaultWishlist,
  alreadyMember,
}: JoinGroupFormProps) {
  const router = useRouter();
  const [displayName, setDisplayName] = useState(defaultDisplayName);
  const [wishlistNote, setWishlistNote] = useState(defaultWishlist);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedName = displayName.trim();
    if (!trimmedName) {
      setError("Please enter the name your friends know you by.");
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch(`/api/groups/${groupId}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: trimmedName,
          wishlistNote: wishlistNote.trim(),
        }),
      });

      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(payload.error ?? "Failed to join this Secret Santa room.");
        setSubmitting(false);
        return;
      }

      router.push(`/groups/${groupId}`);
      router.refresh();
    } catch {
      setError("Network error while joining the room. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div>
        <label
          htmlFor="join-display-name"
          className="block text-sm font-semibold text-amber-100"
        >
          Your Display Name <span aria-hidden="true">*</span>
        </label>
        <p id="join-name-hint" className="mt-0.5 text-xs text-amber-100/70">
          Shown to everyone in this room and to whoever draws you.
        </p>
        <input
          id="join-display-name"
          name="displayName"
          type="text"
          required
          maxLength={60}
          autoComplete="name"
          enterKeyHint="next"
          value={displayName}
          onChange={(e) => {
            setDisplayName(e.target.value);
            if (error) setError(null);
          }}
          aria-describedby="join-name-hint"
          className="mt-1.5 min-h-12 w-full rounded-xl border border-amber-300/30 bg-[#091e16] px-4 py-2.5 text-[#fcf9f2]"
        />
      </div>

      <div>
        <label
          htmlFor="join-wishlist"
          className="block text-sm font-semibold text-amber-100"
        >
          Gift Hint or Wishlist (Optional)
        </label>
        <p id="join-wishlist-hint" className="mt-0.5 text-xs text-amber-100/70">
          Share likes, hobbies, T-shirt size, or dietary notes to help your Secret Santa.
        </p>
        <textarea
          id="join-wishlist"
          name="wishlistNote"
          rows={3}
          maxLength={400}
          value={wishlistNote}
          onChange={(e) => setWishlistNote(e.target.value)}
          aria-describedby="join-wishlist-hint"
          placeholder="e.g. Specialty coffee, sci-fi paperbacks, dark chocolate, size M hoodie"
          className="mt-1.5 w-full rounded-xl border border-amber-300/30 bg-[#091e16] px-4 py-3 text-[#fcf9f2] placeholder:text-amber-100/40"
        />
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-400/40 bg-red-950/75 px-4 py-3 text-sm text-red-100"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={submitting}
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-red-700 px-6 py-3 text-base font-bold text-white shadow-md transition-colors hover:bg-red-800 disabled:cursor-wait disabled:opacity-70"
      >
        <Gift className="h-5 w-5" aria-hidden="true" />
        <span>
          {submitting
            ? "Saving…"
            : alreadyMember
              ? "Update Profile & Enter Room"
              : "Join Secret Santa Room"}
        </span>
      </button>
    </form>
  );
}
