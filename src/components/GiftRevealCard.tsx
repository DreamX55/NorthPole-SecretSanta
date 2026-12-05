"use client";

import Image from "next/image";
import { useState } from "react";
import { ExternalLink, Eye, EyeOff, Gift, Sparkles } from "lucide-react";
import type { RevealedMatch } from "@/lib/types";
import { parseWishlistNote } from "@/lib/wishlist";

interface GiftRevealCardProps {
  groupId: string;
  groupName: string;
  budget: string;
  match: RevealedMatch;
}

export function GiftRevealCard({
  groupId,
  groupName,
  budget,
  match,
}: GiftRevealCardProps) {
  const [hasRecordedReveal, setHasRecordedReveal] = useState(
    Boolean(match.revealedAt)
  );
  const [isVisible, setIsVisible] = useState(false);
  const [revealing, setRevealing] = useState(false);

  async function handleToggleReveal() {
    if (isVisible) {
      setIsVisible(false);
      return;
    }

    if (!hasRecordedReveal) {
      setRevealing(true);
      try {
        await fetch(`/api/groups/${groupId}/reveal`, { method: "POST" });
      } catch {
        // Reveal stays visible locally even if telemetry timestamp update fails
      } finally {
        setRevealing(false);
        setHasRecordedReveal(true);
      }
    }

    setIsVisible(true);
  }

  const showMatchDetails = isVisible;

  return (
    <section
      aria-labelledby="reveal-heading"
      className="relative overflow-hidden rounded-3xl border border-amber-300/35 bg-gradient-to-br from-red-900/90 via-[#1b3a2c] to-[#0f291e] p-6 text-center shadow-2xl sm:p-10"
    >
      <div className="mx-auto max-w-lg space-y-5">
        <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/35 bg-black/25 px-3.5 py-1 text-xs font-semibold text-amber-200">
          <Sparkles className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
          <span>Private Match — Visible Only To You</span>
        </div>

        <h2 id="reveal-heading" className="font-festive text-2xl tracking-wide text-[#fcf9f2] sm:text-3xl">
          {showMatchDetails
            ? "Your Secret Santa Recipient"
            : `Your ${groupName} Match Is Ready`}
        </h2>

        {showMatchDetails ? (
          <div className="rounded-2xl border border-amber-300/40 bg-[#fcf9f2] p-6 text-[#112a1f] shadow-xl transition-opacity duration-300">
            <div className="flex flex-col items-center gap-3">
              {match.receiverAvatarUrl ? (
                <Image
                  src={match.receiverAvatarUrl}
                  alt=""
                  width={68}
                  height={68}
                  className="h-16 w-16 rounded-full object-cover ring-4 ring-red-700/20"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="flex h-16 w-16 items-center justify-center rounded-full bg-red-700 text-2xl font-bold text-white"
                >
                  {match.receiverName.charAt(0).toUpperCase()}
                </span>
              )}

              <div>
                <p className="text-xs font-semibold tracking-wider text-red-700 uppercase">
                  You are buying a gift for
                </p>
                <p className="font-display mt-1 text-3xl font-bold text-[#0b251b]">
                  {match.receiverName}
                </p>
              </div>

              {budget && (
                <p className="rounded-full bg-emerald-900/10 px-3 py-1 text-xs font-semibold text-emerald-900">
                  Suggested budget: {budget}
                </p>
              )}

              <div className="mt-2 w-full rounded-xl border border-emerald-900/15 bg-amber-50/90 p-4 text-left">
                <p className="text-xs font-bold tracking-wide text-emerald-900/75 uppercase">
                  Gift Hint / Wishlist
                </p>
                {(() => {
                  const wishlistItems = parseWishlistNote(match.receiverWishlist);
                  if (wishlistItems.length === 0) {
                    return (
                      <p className="mt-1.5 text-sm leading-relaxed text-[#112a1f]">
                        No wishlist added yet — surprise them with something thoughtful!
                      </p>
                    );
                  }
                  return (
                    <ul className="mt-2 space-y-2">
                      {wishlistItems.map((item) => (
                        <li
                          key={item.id}
                          className="flex flex-col gap-1 rounded-lg border border-emerald-900/10 bg-white/80 px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <span className="text-sm font-medium text-[#112a1f]">
                            {item.name}
                          </span>
                          {item.url && (
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-red-700 underline underline-offset-2 hover:text-red-800"
                            >
                              <span>View Link</span>
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>
                          )}
                        </li>
                      ))}
                    </ul>
                  );
                })()}
              </div>
            </div>
          </div>
        ) : (
          <div className="rounded-2xl border border-dashed border-amber-300/40 bg-black/20 p-8">
            <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-2xl bg-red-700 text-amber-200 shadow-lg ring-2 ring-amber-300/40">
              <Gift className="h-10 w-10" aria-hidden="true" />
            </div>
            <p className="mt-4 text-sm text-amber-100/85">
              {hasRecordedReveal
                ? "Your match is concealed for privacy. Tap below when nobody is looking over your shoulder."
                : "Tap below when nobody is looking over your shoulder."}
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={handleToggleReveal}
          disabled={revealing}
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-amber-500 px-6 py-3 text-base font-bold text-[#091e16] shadow-md transition-colors hover:bg-amber-400 disabled:opacity-70 sm:w-auto"
        >
          {showMatchDetails ? (
            <>
              <EyeOff className="h-5 w-5" aria-hidden="true" />
              <span>Hide Match From Screen</span>
            </>
          ) : (
            <>
              <Eye className="h-5 w-5" aria-hidden="true" />
              <span>
                {revealing
                  ? "Unwrapping…"
                  : hasRecordedReveal
                    ? "Show My Match"
                    : "Unwrap Secret Santa Gift"}
              </span>
            </>
          )}
        </button>
      </div>
    </section>
  );
}
