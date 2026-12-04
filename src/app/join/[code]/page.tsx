import Link from "next/link";
import { redirect } from "next/navigation";
import { Calendar, Coins, Gift, Lock, Users } from "lucide-react";
import { getCurrentUser, getJoinPreviewByCode } from "@/lib/data-store";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { isSandboxMode } from "@/lib/sandbox/store";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import { JoinGroupForm } from "@/components/JoinGroupForm";
import { SandboxLoginPanel } from "@/components/SandboxLoginPanel";

export const dynamic = "force-dynamic";

export default async function JoinGroupPage({
  params,
}: {
  params: Promise<{ code: string }>;
}) {
  const { code } = await params;
  const normalizedCode = decodeURIComponent(code).trim().toUpperCase();

  const { isConfigured } = getSupabasePublicEnv();
  const sandboxActive = isSandboxMode();
  if (!isConfigured && !sandboxActive) {
    redirect("/");
  }

  const user = await getCurrentUser();
  const preview = await getJoinPreviewByCode(normalizedCode, user?.id ?? null);

  if (!preview) {
    return (
      <div className="mx-auto max-w-lg py-8">
        <section className="rounded-3xl border border-red-400/35 bg-[#102e22]/95 p-7 text-center shadow-2xl">
          <h1 className="font-display text-3xl font-bold text-[#fcf9f2]">
            Invite Room Not Found
          </h1>
          <p className="mt-2 text-sm text-amber-100/80">
            No Secret Santa room matches invite code{" "}
            <code className="font-mono text-amber-300">{normalizedCode}</code>. Ask your host for a fresh invite link.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex min-h-12 items-center rounded-xl bg-red-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-red-800"
          >
            Go to Home
          </Link>
        </section>
      </div>
    );
  }

  const { group, memberCount, hostName, existingMembership } = preview;
  const defaultDisplayName =
    existingMembership?.display_name ?? user?.fullName ?? "";

  return (
    <div className="mx-auto max-w-xl space-y-6">
      <section className="rounded-3xl border border-amber-300/30 bg-[#102e22]/60 p-6 shadow-2xl backdrop-blur-[2px] sm:p-8">
        <div className="inline-flex items-center gap-2 rounded-full bg-red-700/80 px-3 py-1 text-xs font-bold text-amber-100">
          <Gift className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Secret Santa Invitation</span>
        </div>

        <h1 className="font-display mt-3 text-3xl font-bold text-[#fcf9f2] sm:text-4xl">
          {group.name}
        </h1>

        {group.description && (
          <p className="mt-2 text-sm leading-relaxed text-amber-100/85">
            {group.description}
          </p>
        )}

        <div className="mt-4 flex flex-wrap gap-2.5 text-xs font-medium text-amber-100/90">
          {hostName && (
            <span className="rounded-lg bg-black/25 px-3 py-1.5">
              Hosted by {hostName}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 rounded-lg bg-black/25 px-3 py-1.5">
            <Users className="h-4 w-4 text-amber-300" aria-hidden="true" />
            {memberCount} joined
          </span>
          {group.budget && (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-black/25 px-3 py-1.5">
              <Coins className="h-4 w-4 text-amber-300" aria-hidden="true" />
              Budget: {group.budget}
            </span>
          )}
          {group.exchange_date && (
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-black/25 px-3 py-1.5">
              <Calendar className="h-4 w-4 text-amber-300" aria-hidden="true" />
              {group.exchange_date}
            </span>
          )}
        </div>

        <div className="mt-6 border-t border-amber-300/20 pt-6">
          {!user ? (
            <div className="space-y-4">
              <p className="text-sm text-amber-100/85">
                {sandboxActive
                  ? "Pick a dummy Gmail account or enter a new email to join this room."
                  : "Sign in with your personal Google account to join this room. Your match will be visible only when you are logged in with this account."}
              </p>
              {sandboxActive ? (
                <SandboxLoginPanel
                  nextPath={`/join/${encodeURIComponent(group.invite_code)}`}
                />
              ) : (
                <GoogleSignInButton
                  nextPath={`/join/${encodeURIComponent(group.invite_code)}`}
                  label="Continue with Google to Join"
                />
              )}
            </div>
          ) : group.status === "started" && !existingMembership ? (
            <div className="rounded-2xl border border-amber-300/30 bg-black/25 p-5 text-center">
              <Lock className="mx-auto h-8 w-8 text-amber-300" aria-hidden="true" />
              <h2 className="font-display mt-2 text-xl font-bold text-[#fcf9f2]">
                Draw Already Started
              </h2>
              <p className="mt-1 text-sm text-amber-100/80">
                The host has already started Secret Santa for this room, so new members cannot join.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {existingMembership && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-400/35 bg-emerald-950/60 px-4 py-3 text-sm text-emerald-100">
                  <span>You already joined this room.</span>
                  <Link
                    href={`/groups/${group.id}`}
                    className="font-bold text-amber-300 underline underline-offset-4"
                  >
                    Go straight to room
                  </Link>
                </div>
              )}

              <JoinGroupForm
                groupId={group.id}
                defaultDisplayName={defaultDisplayName}
                defaultWishlist={existingMembership?.wishlist_note ?? ""}
                alreadyMember={Boolean(existingMembership)}
              />
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
