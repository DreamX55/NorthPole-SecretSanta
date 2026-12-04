import { redirect } from "next/navigation";
import { Lock } from "lucide-react";
import { getCurrentUser } from "@/lib/data-store";
import { isSandboxMode } from "@/lib/sandbox/store";
import { sanitizeNextPath } from "@/lib/sanitize-next";
import { GoogleSignInButton } from "@/components/GoogleSignInButton";
import { SandboxLoginPanel } from "@/components/SandboxLoginPanel";

export const dynamic = "force-dynamic";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const nextPath = sanitizeNextPath(params.next);
  const errorMessage = params.error;

  const user = await getCurrentUser();
  if (user) {
    redirect(nextPath);
  }

  const sandboxActive = isSandboxMode();

  return (
    <div className={`mx-auto py-8 ${sandboxActive ? "max-w-xl" : "max-w-md"}`}>
      <section className="rounded-3xl border border-amber-300/30 bg-[#102e22]/60 p-6 text-center shadow-2xl backdrop-blur-[2px] sm:p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-700 text-amber-200 shadow-md ring-1 ring-amber-300/40">
          <Lock className="h-7 w-7" aria-hidden="true" />
        </div>

        <h1 className="font-display mt-4 text-3xl font-bold text-[#fcf9f2]">
          {sandboxActive ? "Sandbox Dummy Sign-In" : "Sign In Once With Google"}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-amber-100/80">
          {sandboxActive
            ? "Pick a pre-made dummy Gmail or enter your own test email to simulate separate players."
            : "Use your Gmail account so your Secret Santa match stays strictly tied to your personal login."}
        </p>

        {errorMessage && (
          <p
            role="alert"
            className="mt-4 rounded-xl border border-red-400/40 bg-red-950/75 px-4 py-3 text-sm text-red-100"
          >
            Sign-in could not be completed: {errorMessage}
          </p>
        )}

        <div className="mt-6">
          {sandboxActive ? (
            <SandboxLoginPanel nextPath={nextPath} />
          ) : (
            <GoogleSignInButton nextPath={nextPath} />
          )}
        </div>
      </section>
    </div>
  );
}
