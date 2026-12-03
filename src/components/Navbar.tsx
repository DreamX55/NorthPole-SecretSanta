"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Gift, LogOut, Plus } from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";

interface NavbarProps {
  userEmail: string | null;
  userName: string | null;
  avatarUrl: string | null;
  isSandbox: boolean;
}

export function Navbar({
  userEmail,
  userName,
  avatarUrl,
  isSandbox,
}: NavbarProps) {
  const router = useRouter();
  const [signingOut, setSigningOut] = useState(false);

  async function handleSignOut() {
    setSigningOut(true);
    try {
      if (isSandbox) {
        await fetch("/api/sandbox/logout", { method: "POST" });
      } else {
        const supabase = createBrowserSupabaseClient();
        await supabase.auth.signOut();
      }
      router.push("/");
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <header className="relative z-20 border-b border-amber-300/20 bg-[#081912]/90 backdrop-blur-md">
      <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-2 px-4 py-3 sm:gap-3 sm:px-6 lg:px-10">
        <Link
          href="/"
          className="inline-flex min-h-11 min-w-0 items-center gap-2 rounded-lg px-1 text-[#fcf9f2] transition-colors hover:text-amber-200 sm:gap-2.5"
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-red-700 text-amber-100 shadow-sm ring-1 ring-amber-300/40 sm:h-9 sm:w-9">
            <Gift className="h-4 w-4 sm:h-5 sm:w-5" aria-hidden="true" />
          </span>
          <span className="font-display truncate text-base font-bold tracking-tight sm:text-xl">
            NorthPole Santa
          </span>
        </Link>

        <nav aria-label="Primary" className="flex shrink-0 items-center gap-2 sm:gap-3">
          {userEmail ? (
            <>
              <Link
                href="/groups/new"
                className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-red-700 px-3.5 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-800"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">New Group</span>
                <span className="sm:hidden">Create</span>
              </Link>

              <div className="flex items-center gap-2 rounded-xl border border-amber-200/20 bg-[#113124] px-2.5 py-1.5">
                {avatarUrl ? (
                  <Image
                    src={avatarUrl}
                    alt=""
                    width={28}
                    height={28}
                    className="h-7 w-7 rounded-full object-cover ring-1 ring-amber-300/40"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="flex h-7 w-7 items-center justify-center rounded-full bg-amber-500/20 text-xs font-bold text-amber-200"
                  >
                    {(userName ?? userEmail).charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="hidden max-w-36 truncate text-xs font-medium text-amber-100 md:inline">
                  {userName ?? userEmail}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  disabled={signingOut}
                  aria-label="Sign out"
                  className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg text-amber-200/85 transition-colors hover:bg-white/10 hover:text-white disabled:opacity-60"
                >
                  <LogOut className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </>
          ) : (
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center rounded-xl bg-red-700 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-800"
            >
              {isSandbox ? "Sandbox Sign In" : "Sign in with Google"}
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
