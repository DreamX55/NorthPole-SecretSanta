"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight } from "lucide-react";

export function JoinCodeQuickForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = code.trim().toUpperCase();
    if (!cleaned) {
      setError("Enter a group invite code such as NOEL-7K4M.");
      return;
    }
    setError(null);
    router.push(`/join/${encodeURIComponent(cleaned)}`);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 sm:flex-row sm:items-end"
      noValidate
    >
      <div className="flex-1">
        <label
          htmlFor="quick-invite-code"
          className="block text-sm font-semibold text-amber-100"
        >
          Join a Room (enter invite code)
        </label>
        <input
          id="quick-invite-code"
          name="inviteCode"
          type="text"
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            if (error) setError(null);
          }}
          placeholder="e.g. NOEL-4821"
          autoCorrect="off"
          autoCapitalize="characters"
          spellCheck={false}
          enterKeyHint="go"
          aria-invalid={error ? "true" : undefined}
          aria-describedby={error ? "quick-code-error" : undefined}
          className="mt-1.5 min-h-12 w-full rounded-xl border border-amber-300/30 bg-[#0a2118] px-4 py-2.5 text-[#fcf9f2] uppercase placeholder:normal-case placeholder:text-amber-100/45"
        />
      </div>

      <button
        type="submit"
        className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-amber-300/40 bg-[#173f2f] px-5 py-2.5 text-sm font-bold text-amber-100 transition-colors hover:bg-[#1f533e]"
      >
        <span>Join Room</span>
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </button>

      {error && (
        <p
          id="quick-code-error"
          role="alert"
          className="text-sm text-red-300 sm:basis-full"
        >
          {error}
        </p>
      )}
    </form>
  );
}
