"use client";

import { useState, useSyncExternalStore } from "react";
import { Check, Copy, Share2, MessageCircle } from "lucide-react";

interface CopyInviteCardProps {
  groupName: string;
  inviteCode: string;
}

const emptySubscribe = () => () => {};

export function CopyInviteCard({ groupName, inviteCode }: CopyInviteCardProps) {
  const origin = useSyncExternalStore(
    emptySubscribe,
    () => window.location.origin,
    () => ""
  );
  const canNativeShare = useSyncExternalStore(
    emptySubscribe,
    () => typeof navigator !== "undefined" && typeof navigator.share === "function",
    () => false
  );
  const [copied, setCopied] = useState(false);

  const invitePath = `/join/${inviteCode}`;
  const fullUrl = origin ? `${origin}${invitePath}` : invitePath;

  async function handleCopy() {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(fullUrl);
      } else {
        const tempInput = document.createElement("textarea");
        tempInput.value = fullUrl;
        tempInput.setAttribute("readonly", "");
        tempInput.style.position = "fixed";
        tempInput.style.opacity = "0";
        document.body.appendChild(tempInput);
        tempInput.select();
        document.execCommand("copy");
        document.body.removeChild(tempInput);
      }
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  }

  async function handleNativeShare() {
    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `Join ${groupName} Secret Santa`,
          text: `You're invited to "${groupName}" Secret Santa! Sign in with Google to join the room:`,
          url: fullUrl,
        });
      } catch {
        // User cancelled share sheet
      }
    }
  }

  const whatsappHref = `https://wa.me/?text=${encodeURIComponent(
    `Join our "${groupName}" Secret Santa room! Open this link and sign in with your Google account:\n${fullUrl}`
  )}`;

  return (
    <section
      aria-labelledby="invite-heading"
      className="rounded-2xl border border-amber-300/25 bg-[#102e22]/60 p-5 shadow-lg backdrop-blur-[2px]"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold tracking-wider text-amber-300 uppercase">
            Invite Room Link
          </p>
          <h2 id="invite-heading" className="font-display mt-1 text-xl font-bold text-[#fcf9f2]">
            Code: <span className="font-mono text-amber-300">{inviteCode}</span>
          </h2>
          <p className="mt-1 break-all text-xs text-amber-100/75">{fullUrl}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-12 items-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-bold text-[#091e16] shadow-sm transition-colors hover:bg-amber-400"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4" aria-hidden="true" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                <span>Copy Link</span>
              </>
            )}
          </button>

          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-emerald-400/40 bg-emerald-900/50 px-4 py-2.5 text-sm font-semibold text-emerald-100 transition-colors hover:bg-emerald-800/70"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>

          {canNativeShare && (
            <button
              type="button"
              onClick={handleNativeShare}
              className="inline-flex min-h-12 items-center gap-2 rounded-xl border border-amber-200/30 bg-[#173f2f] px-3.5 py-2.5 text-sm font-semibold text-amber-100 transition-colors hover:bg-[#1f503c] sm:hidden"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span>Share</span>
            </button>
          )}
        </div>
      </div>

      <p className="visually-hidden" role="status" aria-live="polite">
        {copied ? "Invite link copied to clipboard." : ""}
      </p>
    </section>
  );
}
