import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurrentUser } from "@/lib/data-store";
import { CreateGroupForm } from "@/components/CreateGroupForm";

export const dynamic = "force-dynamic";

export default async function NewGroupPage() {
  const user = await getCurrentUser();

  if (!user) {
    redirect("/login?next=/groups/new");
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Link
        href="/"
        className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-amber-200 hover:text-amber-100"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>Back to My Groups</span>
      </Link>

      <section className="rounded-3xl border border-amber-300/25 bg-[#102e22]/60 p-6 shadow-2xl backdrop-blur-[2px] sm:p-8">
        <h1 className="font-display text-3xl font-bold text-[#fcf9f2]">
          Create a Secret Santa Group
        </h1>
        <p className="mt-2 text-sm text-amber-100/80">
          Set up a private room and share the invite link with your friends. You decide when to start the draw.
        </p>

        <div className="mt-6">
          <CreateGroupForm defaultDisplayName={user.fullName} />
        </div>
      </section>
    </div>
  );
}
