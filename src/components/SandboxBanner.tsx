"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { FlaskConical, RotateCcw } from "lucide-react";
import { DUMMY_PRESET_ACCOUNTS } from "@/lib/sandbox/presets";

interface SandboxBannerProps {
  currentEmail: string | null;
}

export function SandboxBanner({ currentEmail }: SandboxBannerProps) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleSwitchAccount(email: string, fullName: string) {
    setBusy(true);
    try {
      await fetch("/api/sandbox/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, fullName }),
      });
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  async function handleReset() {
    setBusy(true);
    try {
      await fetch("/api/sandbox/reset", { method: "POST" });
      router.push("/");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="relative z-20 border-b border-amber-400/30 bg-amber-950/90 px-4 py-2 text-xs text-amber-100 sm:px-6 lg:px-10">
      <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <FlaskConical className="h-4 w-4 shrink-0 text-amber-300" aria-hidden="true" />
          <span className="truncate">
            <strong>Local Sandbox</strong>{" "}
            {currentEmail ? (
              <>
                — signed in as <code className="text-amber-300">{currentEmail}</code>
              </>
            ) : (
              "— choose a dummy Gmail to test"
            )}
          </span>
        </div>

        <div className="flex min-w-0 max-w-full flex-wrap items-center gap-1.5">
          <label htmlFor="sandbox-quick-switch" className="visually-hidden">
            Quick switch dummy account
          </label>
          <select
            id="sandbox-quick-switch"
            disabled={busy}
            value={
              DUMMY_PRESET_ACCOUNTS.some((p) => p.email === currentEmail)
                ? currentEmail ?? ""
                : ""
            }
            onChange={(e) => {
              const selected = DUMMY_PRESET_ACCOUNTS.find(
                (p) => p.email === e.target.value
              );
              if (selected) {
                handleSwitchAccount(selected.email, selected.full_name);
              }
            }}
            className="min-h-9 max-w-[min(65vw,16rem)] truncate rounded-lg border border-amber-300/35 bg-[#091e16] px-2.5 py-1 text-xs text-amber-100"
          >
            <option value="" disabled>
              Switch dummy user…
            </option>
            {DUMMY_PRESET_ACCOUNTS.map((preset) => (
              <option key={preset.id} value={preset.email}>
                {preset.full_name} ({preset.email})
              </option>
            ))}
          </select>

          <button
            type="button"
            disabled={busy}
            onClick={handleReset}
            className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-amber-300/30 bg-black/30 px-2.5 py-1 text-xs font-semibold text-amber-200 transition-colors hover:bg-black/50 disabled:opacity-60"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset Demo</span>
          </button>
        </div>
      </div>
    </div>
  );
}
