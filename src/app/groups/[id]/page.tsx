import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getCurrentUser, getGroupRoomData } from "@/lib/data-store";
import { GroupRoomClient } from "@/components/GroupRoomClient";

export const dynamic = "force-dynamic";

export default async function GroupDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: groupId } = await params;
  const user = await getCurrentUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/groups/${groupId}`)}`);
  }

  const roomData = await getGroupRoomData(groupId, user.id);

  if (!roomData) {
    return (
      <div className="mx-auto max-w-lg py-8">
        <section className="rounded-3xl border border-red-400/35 bg-[#102e22]/95 p-7 text-center shadow-2xl">
          <h1 className="font-display text-3xl font-bold text-[#fcf9f2]">
            Group Not Found
          </h1>
          <p className="mt-2 text-sm text-amber-100/80">
            This Secret Santa room does not exist or may have been deleted.
          </p>
          <Link
            href="/"
            className="mt-6 inline-flex min-h-12 items-center rounded-xl bg-red-700 px-5 py-2.5 text-sm font-bold text-white"
          >
            Back to Home
          </Link>
        </section>
      </div>
    );
  }

  const { group, members, exclusions, myMatch, isMember, isHost } = roomData;

  if (!isMember && !isHost) {
    redirect(`/join/${encodeURIComponent(group.invite_code)}`);
  }

  return (
    <div className="space-y-5">
      <Link
        href="/"
        className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-amber-200 hover:text-amber-100"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        <span>All My Groups</span>
      </Link>

      <GroupRoomClient
        key={user.id}
        group={group}
        members={members}
        exclusions={exclusions}
        currentUserId={user.id}
        myMatch={myMatch}
        isSandbox={user.isSandbox}
      />
    </div>
  );
}
