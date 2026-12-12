"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Sparkles } from "lucide-react";

interface CreateGroupFormProps {
  defaultDisplayName: string;
}

export function CreateGroupForm({ defaultDisplayName }: CreateGroupFormProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [budget, setBudget] = useState("");
  const [exchangeDate, setExchangeDate] = useState("");
  const [wishlistDeadline, setWishlistDeadline] = useState("");
  const [hostDisplayName, setHostDisplayName] = useState(defaultDisplayName);
  const [hostWishlist, setHostWishlist] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (name.trim().length < 2) {
      setError("Enter a group name (for example, Church Group or College Friends).");
      return;
    }
    if (!hostDisplayName.trim()) {
      setError("Enter your display name so friends recognize you.");
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const response = await fetch("/api/groups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          description: description.trim(),
          budget: budget.trim(),
          exchangeDate: exchangeDate || undefined,
          wishlistDeadline: wishlistDeadline || undefined,
          hostDisplayName: hostDisplayName.trim(),
          hostWishlist: hostWishlist.trim(),
        }),
      });

      const payload = (await response.json()) as {
        group?: { id: string };
        error?: string;
      };

      if (!response.ok || !payload.group) {
        setError(payload.error ?? "Could not create Secret Santa room.");
        setSubmitting(false);
        return;
      }

      router.push(`/groups/${payload.group.id}`);
      router.refresh();
    } catch {
      setError("Network error while creating group. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5" noValidate>
      <div>
        <label htmlFor="group-name" className="block text-sm font-semibold text-amber-100">
          Group Name <span aria-hidden="true">*</span>
        </label>
        <p id="group-name-hint" className="mt-0.5 text-xs text-amber-100/70">
          Examples: Church Youth 2026, College Hostel Squad, Work Team
        </p>
        <input
          id="group-name"
          name="name"
          type="text"
          required
          maxLength={80}
          value={name}
          onChange={(e) => {
            setName(e.target.value);
            if (error) setError(null);
          }}
          aria-describedby="group-name-hint"
          placeholder="e.g. Church Youth Group"
          className="mt-1.5 min-h-12 w-full rounded-xl border border-amber-300/30 bg-[#091e16] px-4 py-2.5 text-[#fcf9f2] placeholder:text-amber-100/40"
        />
      </div>

      <div>
        <label
          htmlFor="group-description"
          className="block text-sm font-semibold text-amber-100"
        >
          Group Note or Rules (Optional)
        </label>
        <textarea
          id="group-description"
          name="description"
          rows={2}
          maxLength={300}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="e.g. Wrap gifts with a clue card! Meet after Sunday service."
          className="mt-1.5 w-full rounded-xl border border-amber-300/30 bg-[#091e16] px-4 py-2.5 text-[#fcf9f2] placeholder:text-amber-100/40"
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label
            htmlFor="group-budget"
            className="block text-sm font-semibold text-amber-100"
          >
            Gift Budget (Optional)
          </label>
          <input
            id="group-budget"
            name="budget"
            type="text"
            maxLength={60}
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            placeholder="e.g. ₹500 or $20"
            className="mt-1.5 min-h-12 w-full rounded-xl border border-amber-300/30 bg-[#091e16] px-4 py-2.5 text-[#fcf9f2] placeholder:text-amber-100/40"
          />
        </div>

        <div>
          <label
            htmlFor="group-date"
            className="block text-sm font-semibold text-amber-100"
          >
            Exchange Date (Optional)
          </label>
          <input
            id="group-date"
            name="exchangeDate"
            type="date"
            value={exchangeDate}
            onChange={(e) => setExchangeDate(e.target.value)}
            className="mt-1.5 min-h-12 w-full rounded-xl border border-amber-300/30 bg-[#091e16] px-4 py-2.5 text-[#fcf9f2]"
          />
        </div>
      </div>

      <div>
        <label
          htmlFor="group-wishlist-deadline"
          className="block text-sm font-semibold text-amber-100"
        >
          Wishlist Lock Deadline (Optional)
        </label>
        <p id="wishlist-deadline-hint" className="mt-0.5 text-xs text-amber-100/70">
          Last day players can edit their wishlist after the draw. Defaults to 7 days before the exchange date if left blank.
        </p>
        <input
          id="group-wishlist-deadline"
          name="wishlistDeadline"
          type="date"
          value={wishlistDeadline}
          onChange={(e) => setWishlistDeadline(e.target.value)}
          aria-describedby="wishlist-deadline-hint"
          className="mt-1.5 min-h-12 w-full rounded-xl border border-amber-300/30 bg-[#091e16] px-4 py-2.5 text-[#fcf9f2]"
        />
      </div>

      <div className="border-t border-amber-300/20 pt-5">
        <label
          htmlFor="host-display-name"
          className="block text-sm font-semibold text-amber-100"
        >
          Your Name in This Room <span aria-hidden="true">*</span>
        </label>
        <input
          id="host-display-name"
          name="hostDisplayName"
          type="text"
          required
          maxLength={60}
          autoComplete="name"
          value={hostDisplayName}
          onChange={(e) => setHostDisplayName(e.target.value)}
          className="mt-1.5 min-h-12 w-full rounded-xl border border-amber-300/30 bg-[#091e16] px-4 py-2.5 text-[#fcf9f2]"
        />
      </div>

      <div>
        <label
          htmlFor="host-wishlist"
          className="block text-sm font-semibold text-amber-100"
        >
          Your Gift Hint / Wishlist (Optional)
        </label>
        <textarea
          id="host-wishlist"
          name="hostWishlist"
          rows={2}
          maxLength={400}
          value={hostWishlist}
          onChange={(e) => setHostWishlist(e.target.value)}
          placeholder="e.g. Pour-over coffee beans, dark chocolate, guitar picks"
          className="mt-1.5 w-full rounded-xl border border-amber-300/30 bg-[#091e16] px-4 py-2.5 text-[#fcf9f2] placeholder:text-amber-100/40"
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
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-red-700 px-6 py-3 text-base font-bold text-white shadow-lg transition-colors hover:bg-red-800 disabled:cursor-wait disabled:opacity-70"
      >
        <Sparkles className="h-5 w-5" aria-hidden="true" />
        <span>{submitting ? "Creating Room…" : "Create Group & Get Invite Link"}</span>
      </button>
    </form>
  );
}
