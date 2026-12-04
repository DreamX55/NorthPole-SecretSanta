import Link from "next/link";
import { ArrowRight, Crown, Gift, Lock, Plus, Users } from "lucide-react";
import { getCurrentUser, listUserGroups } from "@/lib/data-store";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { isSandboxMode } from "@/lib/sandbox/store";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import { JoinCodeQuickForm } from "@/components/JoinCodeQuickForm";
import { SandboxLoginPanel } from "@/components/SandboxLoginPanel";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const { isConfigured } = getSupabasePublicEnv();
  const sandboxActive = isSandboxMode();

  if (!isConfigured && !sandboxActive) {
    return (
      <div className="mx-auto max-w-2xl space-y-6">
        <section className="rounded-3xl border border-amber-300/35 bg-[#102e22]/95 p-6 shadow-2xl sm:p-8">
          <span className="inline-flex rounded-full bg-amber-500/20 px-3 py-1 text-xs font-bold text-amber-200">
            Setup Needed
          </span>
          <h1 className="font-display mt-3 text-3xl font-bold text-[#fcf9f2]">
            Connect Supabase to Start Playing
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-amber-100/85">
            Add your Supabase project credentials to <code className="rounded bg-black/35 px-1.5 py-0.5 text-amber-200">.env.local</code> to enable Google OAuth login and private match storage.
          </p>
          <ol className="mt-5 list-decimal space-y-2 pl-5 text-sm text-amber-100/90">
            <li>Create a free project on Supabase and run <code className="rounded bg-black/35 px-1.5 py-0.5">supabase/schema.sql</code> in the SQL Editor.</li>
            <li>Enable Google OAuth in Supabase Auth Providers using your Google Cloud OAuth Client ID &amp; Secret.</li>
            <li>Copy <code className="rounded bg-black/35 px-1.5 py-0.5">.env.example</code> to <code className="rounded bg-black/35 px-1.5 py-0.5">.env.local</code> and fill in your URL, anon key, and service role key.</li>
          </ol>
        </section>
      </div>
    );
  }

  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="space-y-8">
        <section className="rounded-3xl border border-amber-300/30 bg-gradient-to-br from-[#123526]/60 via-[#0d271c]/55 to-[#2c1215]/60 p-6 shadow-2xl backdrop-blur-[2px] sm:p-10">
          <div className="mx-auto max-w-4xl text-center">
            {sandboxActive && (
              <span className="inline-flex items-center gap-2 rounded-full border border-amber-300/35 bg-black/25 px-3.5 py-1 text-xs font-semibold text-amber-200">
                <Gift className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                <span>Local Sandbox Mode — Dummy Gmail Testing</span>
              </span>
            )}

            <h1 className="font-display mt-2 text-3xl font-bold tracking-tight text-[#fcf9f2] sm:text-4xl lg:text-[2.75rem] lg:whitespace-nowrap">
              <span className="font-festive font-normal text-amber-200">
                Secret Santa
              </span>{" "}
              for Every Friend Group
            </h1>

            <p className="font-storybook mt-4 text-base leading-relaxed italic text-amber-100/95 sm:text-lg">
              Enjoy fun and customisable secret santa with family, friends, and festivities.
            </p>

            <ul className="mx-auto mt-5 grid max-w-lg grid-cols-1 gap-2 text-left text-sm text-amber-100/85 sm:grid-cols-2 sm:gap-x-6">
              <li className="flex items-center gap-2">
                <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300" />
                <span>Share invite link</span>
              </li>
              <li className="flex items-center gap-2">
                <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300" />
                <span>Sign in with Gmail</span>
              </li>
              <li className="flex items-center gap-2">
                <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300" />
                <span>Exclude couples or siblings pairing</span>
              </li>
              <li className="flex items-center gap-2">
                <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 rounded-full bg-amber-300" />
                <span>Reveal your Secret Giftie</span>
              </li>
            </ul>

            <div className="mx-auto mt-7 max-w-xl">
              {sandboxActive ? (
                <SandboxLoginPanel nextPath="/" />
              ) : (
                <div className="mx-auto max-w-sm">
                  <GoogleSignInButton nextPath="/" />
                </div>
              )}
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-amber-300/20 bg-[#102e22]/55 p-5 shadow-lg backdrop-blur-[2px] sm:p-6">
          <JoinCodeQuickForm />
        </section>

        <section aria-labelledby="how-it-works-heading" className="grid gap-4 sm:grid-cols-3">
          <h2 id="how-it-works-heading" className="visually-hidden">
            How it works
          </h2>
          <article className="rounded-2xl border border-amber-300/20 bg-[#0f2b20]/55 p-5 backdrop-blur-[2px]">
            <Users className="h-6 w-6 text-amber-300" aria-hidden="true" />
            <h3 className="font-display mt-3 text-lg font-bold text-[#fcf9f2]">
              1. Share Room Link
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-amber-100/80">
              Create separate rooms like Church Group or College Friends and drop the link in WhatsApp.
            </p>
          </article>

          <article className="rounded-2xl border border-amber-300/20 bg-[#0f2b20]/55 p-5 backdrop-blur-[2px]">
            <Lock className="h-6 w-6 text-amber-300" aria-hidden="true" />
            <h3 className="font-display mt-3 text-lg font-bold text-[#fcf9f2]">
              2. One Login Per Person
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-amber-100/80">
              Each friend logs in with their own Google account so nobody else can peek at their assignment.
            </p>
          </article>

          <article className="rounded-2xl border border-amber-300/20 bg-[#0f2b20]/55 p-5 backdrop-blur-[2px]">
            <Gift className="h-6 w-6 text-amber-300" aria-hidden="true" />
            <h3 className="font-display mt-3 text-lg font-bold text-[#fcf9f2]">
              3. Host Starts Draw
            </h3>
            <p className="mt-1.5 text-sm leading-relaxed text-amber-100/80">
              Add optional exclusion rules, click Start when everyone is ready, and unwrap your gift match.
            </p>
          </article>
        </section>
      </div>
    );
  }

  const groups = await listUserGroups(user.id);

  return (
    <div className="space-y-7">
      <section className="flex flex-col gap-4 rounded-3xl border border-amber-300/25 bg-[#102e22]/60 p-6 shadow-xl backdrop-blur-[2px] sm:flex-row sm:items-center sm:justify-between sm:p-8">
        <div>
          <h1 className="font-display text-3xl font-bold text-[#fcf9f2] sm:text-4xl">
            My Secret Santa Rooms
          </h1>
          <p className="mt-1.5 text-sm text-amber-100/80">
            Create a new room for friends or open one you already joined.
          </p>
        </div>

        <Link
          href="/groups/new"
          className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-red-700 px-5 py-3 text-sm font-bold text-white shadow-md transition-colors hover:bg-red-800"
        >
          <Plus className="h-5 w-5" aria-hidden="true" />
          <span>Create New Group</span>
        </Link>
      </section>

      <section className="rounded-2xl border border-amber-300/20 bg-[#102e22]/55 p-5 backdrop-blur-[2px]">
        <JoinCodeQuickForm />
      </section>

      {groups.length === 0 ? (
        <section className="rounded-2xl border border-dashed border-amber-300/30 bg-[#0d271c]/55 p-8 text-center backdrop-blur-[2px]">
          <Gift className="mx-auto h-10 w-10 text-amber-300" aria-hidden="true" />
          <h2 className="font-display mt-3 text-2xl font-bold text-[#fcf9f2]">
            No Groups Joined Yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-amber-100/80">
            Start by creating a room and sharing its invite link, or paste an invite code from a friend above.
          </p>
        </section>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {groups.map((group) => {
            const isHost = group.host_id === user.id;
            return (
              <li key={group.id}>
                <Link
                  href={`/groups/${group.id}`}
                  className="flex h-full flex-col justify-between rounded-2xl border border-amber-300/25 bg-[#102e22]/60 p-5 shadow-lg backdrop-blur-[2px] transition-colors hover:border-amber-300/55 hover:bg-[#14392a]/75"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${
                          group.status === "started"
                            ? "bg-emerald-400/20 text-emerald-200"
                            : "bg-amber-400/20 text-amber-200"
                        }`}
                      >
                        {group.status === "started" ? "Match Ready" : "Waiting in Lobby"}
                      </span>
                      {isHost && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300">
                          <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Host</span>
                        </span>
                      )}
                    </div>

                    <h2 className="font-display mt-3 text-2xl font-bold text-[#fcf9f2]">
                      {group.name}
                    </h2>
                    <p className="mt-1 font-mono text-xs text-amber-200/75">
                      Invite Code: {group.invite_code}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center justify-between border-t border-amber-300/15 pt-3 text-xs font-semibold text-amber-200">
                    <span>
                      {group.status === "started"
                        ? "Open to view your match"
                        : "Open lobby"}
                    </span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
