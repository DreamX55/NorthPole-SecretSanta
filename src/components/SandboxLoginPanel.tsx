"use client";

import { useState } from "react";
import { FlaskConical, UserCheck } from "lucide-react";
import { sanitizeNextPath } from "@/lib/sanitize-next";
import { DUMMY_PRESET_ACCOUNTS } from "@/lib/sandbox/presets";

interface SandboxLoginPanelProps {
  nextPath?: string;
}

export function SandboxLoginPanel({ nextPath = "/" }: SandboxLoginPanelProps) {
  const [customEmail, setCustomEmail] = useState("");
  const [customName, setCustomName] = useState("");
  const [loadingEmail, setLoadingEmail] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function signInAs(email: string, fullName?: string) {
    setLoadingEmail(email);
    setError(null);

    try {
      const response = await fetch("/api/sandbox/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, fullName }),
      });

      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(payload.error ?? "Failed to sign in with dummy account.");
        setLoadingEmail(null);
        return;
      }

      const safeNext = sanitizeNextPath(nextPath);
      window.location.assign(safeNext);
    } catch {
      setError("Network error during sandbox login.");
      setLoadingEmail(null);
    }
  }

  function handleCustomSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const cleaned = customEmail.trim();
    if (!cleaned || !cleaned.includes("@")) {
      setError("Enter a valid dummy Gmail address such as friend6@gmail.com.");
      return;
    }
    signInAs(cleaned, customName.trim() || undefined);
  }

  return (
    <div className="space-y-5 text-left">
      <div className="rounded-xl border border-amber-300/35 bg-amber-500/15 px-4 py-3 text-xs leading-relaxed text-amber-100">
        <p className="flex items-center gap-1.5 font-bold text-amber-300">
          <FlaskConical className="h-4 w-4" aria-hidden="true" />
          <span>Local Sandbox Mode Active</span>
        </p>
        <p className="mt-1">
          Supabase is not configured yet, so you can sign in with pre-built dummy Gmail accounts or enter any test email below.
        </p>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-bold tracking-wide text-amber-200 uppercase">
          One-Click Dummy Gmail Accounts
        </p>
        <div className="grid gap-2 sm:grid-cols-2">
          {DUMMY_PRESET_ACCOUNTS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              disabled={loadingEmail !== null}
              onClick={() => signInAs(preset.email, preset.full_name)}
              className="flex min-h-12 items-center justify-between gap-2 rounded-xl border border-amber-300/25 bg-[#091e16] px-3.5 py-2 text-left transition-colors hover:border-amber-300/60 hover:bg-[#14392a] disabled:opacity-60"
            >
              <span className="min-w-0">
                <span className="block truncate text-sm font-bold text-[#fcf9f2]">
                  {preset.full_name}
                </span>
                <span className="block truncate font-mono text-xs text-amber-200/75">
                  {preset.email}
                </span>
              </span>
              <UserCheck
                className="h-4 w-4 shrink-0 text-amber-300"
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      </div>

      <form
        onSubmit={handleCustomSubmit}
        className="space-y-3 border-t border-amber-300/20 pt-4"
        noValidate
      >
        <p className="text-xs font-bold tracking-wide text-amber-200 uppercase">
          Or Sign In With Any Custom Dummy Email
        </p>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="sandbox-custom-email"
              className="block text-xs font-semibold text-amber-100"
            >
              Dummy Email <span aria-hidden="true">*</span>
            </label>
            <input
              id="sandbox-custom-email"
              type="email"
              required
              value={customEmail}
              onChange={(e) => {
                setCustomEmail(e.target.value);
                if (error) setError(null);
              }}
              placeholder="e.g. sam.friend@gmail.com"
              className="mt-1 min-h-12 w-full rounded-xl border border-amber-300/30 bg-[#091e16] px-3.5 py-2 text-sm text-[#fcf9f2] placeholder:text-amber-100/40"
            />
          </div>

          <div>
            <label
              htmlFor="sandbox-custom-name"
              className="block text-xs font-semibold text-amber-100"
            >
              Display Name (Optional)
            </label>
            <input
              id="sandbox-custom-name"
              type="text"
              value={customName}
              onChange={(e) => setCustomName(e.target.value)}
              placeholder="e.g. Sam"
              className="mt-1 min-h-12 w-full rounded-xl border border-amber-300/30 bg-[#091e16] px-3.5 py-2 text-sm text-[#fcf9f2] placeholder:text-amber-100/40"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loadingEmail !== null}
          className="inline-flex min-h-12 w-full items-center justify-center rounded-xl bg-red-700 px-5 py-2.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-red-800 disabled:opacity-65"
        >
          {loadingEmail ? "Signing in…" : "Sign In as Custom Dummy User"}
        </button>
      </form>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-400/40 bg-red-950/80 px-3.5 py-2.5 text-sm text-red-100"
        >
          {error}
        </p>
      )}
    </div>
  );
}
