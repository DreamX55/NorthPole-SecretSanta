"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Ban,
  Calendar,
  Coins,
  Crown,
  Pencil,
  Play,
  RefreshCw,
  ShieldAlert,
  Trash2,
  Users,
} from "lucide-react";
import { createBrowserSupabaseClient } from "@/lib/supabase/client";
import type {
  GroupExclusion,
  GroupMember,
  RevealedMatch,
  SecretSantaGroup,
} from "@/lib/types";
import { CopyInviteCard } from "./CopyInviteCard";
import { GiftRevealCard } from "./GiftRevealCard";
import { WishlistBuilder } from "./WishlistBuilder";
import { isWishlistLocked } from "@/lib/wishlist-deadline";

interface GroupRoomClientProps {
  group: SecretSantaGroup;
  members: GroupMember[];
  exclusions: GroupExclusion[];
  currentUserId: string;
  myMatch: RevealedMatch | null;
  isSandbox: boolean;
}

export function GroupRoomClient({
  group,
  members,
  exclusions,
  currentUserId,
  myMatch,
  isSandbox,
}: GroupRoomClientProps) {
  const router = useRouter();
  const isHost = group.host_id === currentUserId;
  const currentMember = members.find((m) => m.user_id === currentUserId);

  const [wishlistNote, setWishlistNote] = useState(
    currentMember?.wishlist_note ?? ""
  );
  const [displayName, setDisplayName] = useState(
    currentMember?.display_name ?? ""
  );
  const [savingWishlist, setSavingWishlist] = useState(false);

  const [giverId, setGiverId] = useState(members[0]?.user_id ?? "");
  const [blockedReceiverId, setBlockedReceiverId] = useState(
    members[1]?.user_id ?? ""
  );
  const [mutualExclusion, setMutualExclusion] = useState(true);
  const [savingExclusion, setSavingExclusion] = useState(false);

  const [starting, setStarting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [savingRoomDetails, setSavingRoomDetails] = useState(false);
  const [editBudget, setEditBudget] = useState(group.budget ?? "");
  const [editDate, setEditDate] = useState(group.exchange_date ?? "");
  const [editDeadline, setEditDeadline] = useState(group.wishlist_deadline ?? "");
  const [editDescription, setEditDescription] = useState(group.description ?? "");
  const [refreshing, setRefreshing] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const startDialogRef = useRef<HTMLDialogElement>(null);
  const deleteDialogRef = useRef<HTMLDialogElement>(null);
  const editRoomDialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (isSandbox) {
      return undefined;
    }

    try {
      const supabase = createBrowserSupabaseClient();
      const channel = supabase
        .channel(`room-${group.id}`)
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "group_members",
            filter: `group_id=eq.${group.id}`,
          },
          () => {
            router.refresh();
          }
        )
        .on(
          "postgres_changes",
          {
            event: "UPDATE",
            schema: "public",
            table: "groups",
            filter: `id=eq.${group.id}`,
          },
          () => {
            router.refresh();
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    } catch {
      return undefined;
    }
  }, [group.id, isSandbox, router]);

  async function handleRefresh() {
    setRefreshing(true);
    router.refresh();
    window.setTimeout(() => setRefreshing(false), 600);
  }

  async function saveProfileAndWishlist(nextWishlistNote: string) {
    if (!displayName.trim()) {
      setErrorMessage("Display name cannot be empty.");
      return;
    }

    setSavingWishlist(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const response = await fetch(`/api/groups/${group.id}/join`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          displayName: displayName.trim(),
          wishlistNote: nextWishlistNote.trim(),
        }),
      });
      const payload = (await response.json()) as {
        error?: string;
        wishlistNotified?: boolean;
      };
      if (!response.ok) {
        setErrorMessage(payload.error ?? "Could not save your wishlist.");
      } else {
        setWishlistNote(nextWishlistNote);
        setStatusMessage(
          payload.wishlistNotified
            ? "Your wishlist was saved and your Secret Santa was notified by email!"
            : "Your wishlist and display name were saved."
        );
        router.refresh();
      }
    } catch {
      setErrorMessage("Network error while saving your wishlist.");
    } finally {
      setSavingWishlist(false);
    }
  }

  async function handleSaveDisplayName(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    await saveProfileAndWishlist(wishlistNote);
  }

  async function handleAddExclusion(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!giverId || !blockedReceiverId || giverId === blockedReceiverId) {
      setErrorMessage("Select two different members to add an exclusion pair.");
      return;
    }

    setSavingExclusion(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const response = await fetch(`/api/groups/${group.id}/exclusions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          giverId,
          blockedReceiverId,
          mutual: mutualExclusion,
        }),
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        setErrorMessage(payload.error ?? "Could not add exclusion rule.");
      } else {
        setStatusMessage("Exclusion pair saved.");
        router.refresh();
      }
    } catch {
      setErrorMessage("Network error while saving exclusion rule.");
    } finally {
      setSavingExclusion(false);
    }
  }

  async function handleDeleteExclusion(exclusionId: string) {
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const response = await fetch(
        `/api/groups/${group.id}/exclusions?exclusionId=${encodeURIComponent(
          exclusionId
        )}`,
        { method: "DELETE" }
      );
      if (response.ok) {
        setStatusMessage("Exclusion rule removed.");
        router.refresh();
      }
    } catch {
      setErrorMessage("Network error while removing exclusion rule.");
    }
  }

  async function handleConfirmStart() {
    setStarting(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const response = await fetch(`/api/groups/${group.id}/start`, {
        method: "POST",
      });
      const payload = (await response.json()) as {
        error?: string;
        emailNotifications?: { sent?: number; configured?: boolean };
      };
      if (!response.ok) {
        setErrorMessage(payload.error ?? "Failed to start Secret Santa.");
        startDialogRef.current?.close();
        setStarting(false);
        return;
      }

      if (payload.emailNotifications?.sent && payload.emailNotifications.sent > 0) {
        setStatusMessage(
          `Secret Santa started! Notification emails sent to ${payload.emailNotifications.sent} players.`
        );
      }

      startDialogRef.current?.close();
      router.refresh();
    } catch {
      setErrorMessage("Network error while starting Secret Santa.");
      startDialogRef.current?.close();
      setStarting(false);
    }
  }

  async function handleLeaveLobby() {
    setLeaving(true);
    setErrorMessage(null);

    try {
      const response = await fetch(`/api/groups/${group.id}/join`, {
        method: "DELETE",
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        setErrorMessage(payload.error ?? "Could not leave this room.");
        setLeaving(false);
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setErrorMessage("Network error while leaving the room.");
      setLeaving(false);
    }
  }

  async function handleSaveRoomDetails(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSavingRoomDetails(true);
    setErrorMessage(null);
    setStatusMessage(null);

    try {
      const response = await fetch(`/api/groups/${group.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          budget: editBudget.trim(),
          exchangeDate: editDate || null,
          wishlistDeadline: editDeadline || null,
          description: editDescription.trim(),
        }),
      });
      const payload = (await response.json()) as {
        error?: string;
        emailNotifications?: { sent: number };
      };
      if (!response.ok) {
        setErrorMessage(payload.error ?? "Could not update room details.");
        editRoomDialogRef.current?.close();
        setSavingRoomDetails(false);
        return;
      }

      editRoomDialogRef.current?.close();
      setSavingRoomDetails(false);
      const sentCount = payload.emailNotifications?.sent ?? 0;
      setStatusMessage(
        sentCount > 0
          ? `Room details updated and ${sentCount} member(s) notified by email.`
          : "Room details updated."
      );
      router.refresh();
    } catch {
      setErrorMessage("Network error while updating room details.");
      editRoomDialogRef.current?.close();
      setSavingRoomDetails(false);
    }
  }

  async function handleConfirmDelete() {
    setDeleting(true);
    setErrorMessage(null);

    try {
      const response = await fetch(`/api/groups/${group.id}`, {
        method: "DELETE",
      });
      const payload = (await response.json()) as { error?: string };
      if (!response.ok) {
        setErrorMessage(payload.error ?? "Failed to delete this group.");
        deleteDialogRef.current?.close();
        setDeleting(false);
        return;
      }

      deleteDialogRef.current?.close();
      router.push("/");
      router.refresh();
    } catch {
      setErrorMessage("Network error while deleting this group.");
      deleteDialogRef.current?.close();
      setDeleting(false);
    }
  }

  const memberNameById = new Map(
    members.map((m) => [m.user_id, m.display_name])
  );
  const { locked: wishlistLocked, deadline: effectiveWishlistDeadline } =
    isWishlistLocked(group.status, group.exchange_date, group.wishlist_deadline);

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border border-amber-300/25 bg-[#0f2b20]/60 p-6 shadow-xl backdrop-blur-[2px] sm:p-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-bold uppercase ${
                  group.status === "started"
                    ? "bg-emerald-400/20 text-emerald-200 ring-1 ring-emerald-400/40"
                    : "bg-amber-400/20 text-amber-200 ring-1 ring-amber-400/40"
                }`}
              >
                {group.status === "started" ? "Draw Complete" : "Waiting in Lobby"}
              </span>
              {isHost && (
                <span className="inline-flex items-center gap-1 rounded-full bg-red-700/80 px-3 py-1 text-xs font-bold text-amber-100">
                  <Crown className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>You Are Host</span>
                </span>
              )}
            </div>

            <h1 className="font-display mt-3 text-3xl font-bold text-[#fcf9f2] sm:text-4xl">
              {group.name}
            </h1>

            {group.description && (
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-amber-100/80">
                {group.description}
              </p>
            )}

            <div className="mt-4 flex flex-wrap gap-3 text-xs font-medium text-amber-100/85">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-black/25 px-3 py-1.5">
                <Users className="h-4 w-4 text-amber-300" aria-hidden="true" />
                {members.length} {members.length === 1 ? "player" : "players"} joined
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
                  Exchange: {group.exchange_date}
                </span>
              )}
              {effectiveWishlistDeadline && (
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-black/25 px-3 py-1.5">
                  <Calendar className="h-4 w-4 text-amber-300" aria-hidden="true" />
                  Wishlist deadline: {effectiveWishlistDeadline}
                </span>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-start">
            {isHost && (
              <button
                type="button"
                onClick={() => {
                  setEditBudget(group.budget ?? "");
                  setEditDate(group.exchange_date ?? "");
                  setEditDeadline(group.wishlist_deadline ?? "");
                  setEditDescription(group.description ?? "");
                  editRoomDialogRef.current?.showModal();
                }}
                className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-amber-300/35 bg-[#1a4332] px-4 py-2 text-xs font-semibold text-amber-100 transition-colors hover:bg-[#235842]"
              >
                <Pencil className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                <span>{group.budget ? "Edit Budget / Date" : "Add Budget / Date"}</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleRefresh}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-amber-200/30 bg-[#153a2b] px-4 py-2 text-xs font-semibold text-amber-100 transition-colors hover:bg-[#1c4b38]"
            >
              <RefreshCw
                className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              <span>Refresh Room</span>
            </button>
          </div>
        </div>

        {isHost && (
          <dialog
            ref={editRoomDialogRef}
            aria-labelledby="edit-room-dialog-title"
            className="m-auto w-[min(92vw,28rem)] rounded-2xl border border-amber-300/35 bg-[#0f2b20] p-6 text-[#fcf9f2] shadow-2xl"
          >
            <h1
              id="edit-room-dialog-title"
              className="font-display text-2xl font-bold text-[#fcf9f2]"
            >
              Edit Room Details
            </h1>
            <p className="mt-1.5 text-xs leading-relaxed text-amber-100/80">
              Changing the budget or exchange date emails everyone in this room automatically.
            </p>

            <form onSubmit={handleSaveRoomDetails} className="mt-4 space-y-4">
              <div>
                <label
                  htmlFor="edit-room-budget"
                  className="block text-sm font-semibold text-amber-100"
                >
                  Gift Budget
                </label>
                <input
                  id="edit-room-budget"
                  type="text"
                  maxLength={60}
                  value={editBudget}
                  onChange={(e) => setEditBudget(e.target.value)}
                  placeholder="e.g. ₹500 or $20"
                  className="mt-1.5 min-h-12 w-full rounded-xl border border-amber-300/30 bg-[#091e16] px-3.5 py-2 text-[#fcf9f2] placeholder:text-amber-100/40"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-room-date"
                  className="block text-sm font-semibold text-amber-100"
                >
                  Exchange Date
                </label>
                <input
                  id="edit-room-date"
                  type="date"
                  value={editDate}
                  onChange={(e) => setEditDate(e.target.value)}
                  className="mt-1.5 min-h-12 w-full rounded-xl border border-amber-300/30 bg-[#091e16] px-3.5 py-2 text-[#fcf9f2]"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-room-deadline"
                  className="block text-sm font-semibold text-amber-100"
                >
                  Wishlist Lock Deadline (Optional)
                </label>
                <p className="mt-0.5 text-xs text-amber-100/70">
                  Defaults to 7 days before the exchange date if left blank.
                </p>
                <input
                  id="edit-room-deadline"
                  type="date"
                  value={editDeadline}
                  onChange={(e) => setEditDeadline(e.target.value)}
                  className="mt-1.5 min-h-12 w-full rounded-xl border border-amber-300/30 bg-[#091e16] px-3.5 py-2 text-[#fcf9f2]"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-room-description"
                  className="block text-sm font-semibold text-amber-100"
                >
                  Room Note
                </label>
                <textarea
                  id="edit-room-description"
                  rows={2}
                  maxLength={300}
                  value={editDescription}
                  onChange={(e) => setEditDescription(e.target.value)}
                  className="mt-1.5 w-full rounded-xl border border-amber-300/30 bg-[#091e16] px-3.5 py-2.5 text-[#fcf9f2]"
                />
              </div>

              <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  autoFocus
                  onClick={() => editRoomDialogRef.current?.close()}
                  className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-amber-200/30 bg-[#173f2f] px-5 py-2.5 text-sm font-semibold text-amber-100 transition-colors hover:bg-[#1f503c] sm:w-auto"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={savingRoomDetails}
                  className="inline-flex min-h-12 items-center justify-center rounded-xl bg-red-700 px-5 py-2.5 text-sm font-bold text-white shadow-md transition-colors hover:bg-red-800 disabled:opacity-65"
                >
                  {savingRoomDetails ? "Saving…" : "Save Details"}
                </button>
              </div>
            </form>
          </dialog>
        )}
      </section>

      {errorMessage && (
        <div
          role="alert"
          className="rounded-xl border border-red-400/45 bg-red-950/80 px-4 py-3 text-sm text-red-100"
        >
          {errorMessage}
        </div>
      )}

      {statusMessage && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-xl border border-emerald-400/40 bg-emerald-950/80 px-4 py-3 text-sm text-emerald-100"
        >
          {statusMessage}
        </div>
      )}

      {group.status === "started" && myMatch ? (
        <GiftRevealCard
          groupId={group.id}
          groupName={group.name}
          budget={group.budget}
          match={myMatch}
        />
      ) : (
        <CopyInviteCard groupName={group.name} inviteCode={group.invite_code} />
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section
          aria-labelledby="members-heading"
          className="rounded-2xl border border-amber-300/20 bg-[#102e22]/60 p-5 shadow-lg backdrop-blur-[2px] sm:p-6"
        >
          <h2 id="members-heading" className="font-display text-xl font-bold text-[#fcf9f2]">
            Players in This Room ({members.length})
          </h2>
          <p className="mt-1 text-xs text-amber-100/75">
            {group.status === "lobby"
              ? "Waiting for everyone to sign in with Google before the host starts the draw."
              : "Pairings are sealed. Only you can view who you are buying for."}
          </p>

          <ul className="mt-4 space-y-2.5">
            {members.map((member) => {
              const memberIsHost = member.user_id === group.host_id;
              const isSelf = member.user_id === currentUserId;
              return (
                <li
                  key={member.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-amber-200/15 bg-[#0a2118] px-3.5 py-2.5"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {member.profile?.avatar_url ? (
                      <Image
                        src={member.profile.avatar_url}
                        alt=""
                        width={36}
                        height={36}
                        className="h-9 w-9 shrink-0 rounded-full object-cover ring-1 ring-amber-300/35"
                      />
                    ) : (
                      <span
                        aria-hidden="true"
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-700/80 text-sm font-bold text-amber-100"
                      >
                        {member.display_name.charAt(0).toUpperCase()}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#fcf9f2]">
                        {member.display_name}{" "}
                        {isSelf && (
                          <span className="text-xs font-normal text-amber-300">
                            (You)
                          </span>
                        )}
                      </p>
                      {member.wishlist_note ? (
                        <p className="truncate text-xs text-emerald-200/80">
                          Wishlist added
                        </p>
                      ) : (
                        <p className="text-xs text-amber-100/50">
                          No wishlist note yet
                        </p>
                      )}
                    </div>
                  </div>

                  {memberIsHost && (
                    <span className="shrink-0 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
                      Host
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </section>

        <section
          aria-labelledby="wishlist-heading"
          className="rounded-2xl border border-amber-300/20 bg-[#102e22]/60 p-5 shadow-lg backdrop-blur-[2px] sm:p-6"
        >
          <h2 id="wishlist-heading" className="font-display text-xl font-bold text-[#fcf9f2]">
            Your Gift Hint
          </h2>
          <p className="mt-1 text-xs text-amber-100/75">
            Help your Secret Santa choose a gift you will enjoy.
          </p>

          <form onSubmit={handleSaveDisplayName} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <label
                htmlFor="room-display-name"
                className="block text-sm font-semibold text-amber-100"
              >
                Display Name
              </label>
              <input
                id="room-display-name"
                type="text"
                required
                maxLength={60}
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="mt-1.5 min-h-12 w-full rounded-xl border border-amber-300/30 bg-[#0a2118] px-3.5 py-2 text-[#fcf9f2]"
              />
            </div>

            <button
              type="submit"
              disabled={savingWishlist}
              className="inline-flex min-h-12 shrink-0 items-center justify-center rounded-xl border border-amber-300/40 bg-[#173f2f] px-5 py-2.5 text-sm font-bold text-amber-100 transition-colors hover:bg-[#1f533e] disabled:opacity-65"
            >
              {savingWishlist ? "Saving…" : "Save Name"}
            </button>
          </form>

          <div className="mt-5 border-t border-amber-300/15 pt-5">
            {wishlistLocked ? (
              <p className="mb-4 rounded-xl border border-amber-300/35 bg-amber-950/60 px-3.5 py-2.5 text-xs leading-relaxed text-amber-100">
                Wishlist editing locked after <strong>{effectiveWishlistDeadline}</strong> so your Secret Santa has time to order your gift.
              </p>
            ) : (
              effectiveWishlistDeadline && (
                <p className="mb-3 text-xs text-amber-200/80">
                  Editable through <strong>{effectiveWishlistDeadline}</strong>.
                </p>
              )
            )}
            <WishlistBuilder
              initialRawWishlist={wishlistNote}
              onSaveSerialized={saveProfileAndWishlist}
              disabled={savingWishlist || wishlistLocked}
            />
          </div>
        </section>
      </div>

      {isHost && group.status === "lobby" && (
        <section
          aria-labelledby="host-controls-heading"
          className="rounded-3xl border border-amber-400/35 bg-[#123326]/65 p-5 shadow-xl backdrop-blur-[2px] sm:p-7"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2
                id="host-controls-heading"
                className="font-display text-2xl font-bold text-[#fcf9f2]"
              >
                Host Controls
              </h2>
              <p className="mt-1 text-sm text-amber-100/80">
                Optionally block specific pairs (like siblings or couples) before starting the draw.
              </p>
            </div>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-5">
            <div className="space-y-4 lg:col-span-3">
              <h3 className="flex items-center gap-2 text-sm font-bold tracking-wide text-amber-300 uppercase">
                <Ban className="h-4 w-4" aria-hidden="true" />
                <span>Exclusion Pairs ({exclusions.length})</span>
              </h3>

              {members.length >= 2 ? (
                <form
                  onSubmit={handleAddExclusion}
                  className="grid gap-3 rounded-2xl border border-amber-300/20 bg-[#0a2118] p-4 sm:grid-cols-2"
                >
                  <div>
                    <label
                      htmlFor="excl-giver"
                      className="block text-xs font-semibold text-amber-100"
                    >
                      Person A
                    </label>
                    <select
                      id="excl-giver"
                      value={giverId}
                      onChange={(e) => setGiverId(e.target.value)}
                      className="mt-1 min-h-12 w-full rounded-xl border border-amber-300/30 bg-[#102e22] px-3 py-2 text-sm text-[#fcf9f2]"
                    >
                      {members.map((m) => (
                        <option key={m.user_id} value={m.user_id}>
                          {m.display_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="excl-receiver"
                      className="block text-xs font-semibold text-amber-100"
                    >
                      Cannot Draw Person B
                    </label>
                    <select
                      id="excl-receiver"
                      value={blockedReceiverId}
                      onChange={(e) => setBlockedReceiverId(e.target.value)}
                      className="mt-1 min-h-12 w-full rounded-xl border border-amber-300/30 bg-[#102e22] px-3 py-2 text-sm text-[#fcf9f2]"
                    >
                      {members.map((m) => (
                        <option key={m.user_id} value={m.user_id}>
                          {m.display_name}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-2.5 sm:col-span-2">
                    <input
                      id="excl-mutual"
                      type="checkbox"
                      checked={mutualExclusion}
                      onChange={(e) => setMutualExclusion(e.target.checked)}
                      className="h-5 w-5 rounded accent-amber-500"
                    />
                    <label
                      htmlFor="excl-mutual"
                      className="text-xs font-medium text-amber-100"
                    >
                      Block both ways (neither can draw the other)
                    </label>
                  </div>

                  <button
                    type="submit"
                    disabled={savingExclusion}
                    className="inline-flex min-h-12 items-center justify-center rounded-xl border border-amber-300/35 bg-[#173f2f] px-4 py-2 text-sm font-bold text-amber-100 transition-colors hover:bg-[#1f533e] sm:col-span-2"
                  >
                    {savingExclusion ? "Adding…" : "Add Exclusion Rule"}
                  </button>
                </form>
              ) : (
                <p className="text-xs text-amber-100/70">
                  Wait for at least 2 members to join before adding exclusion pairs.
                </p>
              )}

              {exclusions.length > 0 && (
                <ul className="space-y-2">
                  {exclusions.map((rule) => {
                    const giverName =
                      memberNameById.get(rule.giver_id) ?? "Member";
                    const blockedName =
                      memberNameById.get(rule.blocked_receiver_id) ?? "Member";
                    return (
                      <li
                        key={rule.id}
                        className="flex items-center justify-between gap-3 rounded-xl border border-amber-200/15 bg-[#0a2118] px-3.5 py-2 text-xs text-amber-100"
                      >
                        <span>
                          <strong>{giverName}</strong> cannot draw{" "}
                          <strong>{blockedName}</strong>
                        </span>
                        <button
                          type="button"
                          onClick={() => handleDeleteExclusion(rule.id)}
                          aria-label={`Remove exclusion ${giverName} to ${blockedName}`}
                          className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-lg text-red-300 transition-colors hover:bg-red-950/70"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="flex flex-col justify-between rounded-2xl border border-amber-300/25 bg-[#0a2118] p-5 lg:col-span-2">
              <div>
                <h3 className="flex items-center gap-2 text-sm font-bold tracking-wide text-amber-300 uppercase">
                  <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                  <span>Ready To Draw?</span>
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-amber-100/80">
                  Once you start Secret Santa, the room locks, every player gets one private match, and the draw cannot be undone.
                </p>
                {members.length === 2 && (
                  <p className="mt-2 rounded-lg bg-amber-500/15 px-3 py-2 text-xs text-amber-200">
                    Note: With 2 players, both people automatically draw each other. 3 or more players is recommended.
                  </p>
                )}
              </div>

              <button
                type="button"
                disabled={members.length < 2 || starting}
                onClick={() => startDialogRef.current?.showModal()}
                className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-red-700 px-5 py-3 text-base font-bold text-white shadow-lg transition-colors hover:bg-red-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Play className="h-5 w-5" aria-hidden="true" />
                <span>
                  {members.length < 2
                    ? "Need At Least 2 Players"
                    : "Start Secret Santa"}
                </span>
              </button>
            </div>
          </div>

          <dialog
            ref={startDialogRef}
            aria-labelledby="start-dialog-title"
            className="m-auto w-[min(92vw,28rem)] rounded-2xl border border-amber-300/35 bg-[#0f2b20] p-6 text-[#fcf9f2] shadow-2xl"
          >
            <h1
              id="start-dialog-title"
              className="font-display text-2xl font-bold text-[#fcf9f2]"
            >
              Start Secret Santa Draw?
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-amber-100/85">
              You are about to lock <strong>{group.name}</strong> with{" "}
              <strong>{members.length}</strong> joined players and{" "}
              <strong>{exclusions.length}</strong> exclusion rules. Everyone will immediately see their assigned gift recipient.
            </p>

            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <form method="dialog">
                <button
                  type="submit"
                  autoFocus
                  className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-amber-200/30 bg-[#173f2f] px-5 py-2.5 text-sm font-semibold text-amber-100 transition-colors hover:bg-[#1f503c] sm:w-auto"
                >
                  Cancel
                </button>
              </form>
              <button
                type="button"
                onClick={handleConfirmStart}
                disabled={starting}
                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-red-700 px-5 py-2.5 text-sm font-bold text-white shadow-md transition-colors hover:bg-red-800 disabled:opacity-65"
              >
                {starting ? "Assigning Pairs…" : "Confirm & Start Draw"}
              </button>
            </div>
          </dialog>
        </section>
      )}

      {!isHost && group.status === "lobby" && (
        <section
          aria-labelledby="leave-group-heading"
          className="flex flex-col gap-3 rounded-2xl border border-amber-300/20 bg-[#0a2118]/85 p-5 sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <h2
              id="leave-group-heading"
              className="text-sm font-bold text-amber-100"
            >
              Leave This Lobby
            </h2>
            <p className="mt-0.5 text-xs text-amber-100/75">
              You can step out of this group anytime before the host starts the draw.
            </p>
          </div>

          <button
            type="button"
            disabled={leaving}
            onClick={handleLeaveLobby}
            className="inline-flex min-h-11 shrink-0 items-center justify-center rounded-xl border border-amber-300/35 bg-[#173f2f] px-4 py-2 text-sm font-bold text-amber-100 transition-colors hover:bg-[#1f533e] disabled:opacity-60"
          >
            {leaving ? "Leaving…" : "Leave Lobby"}
          </button>
        </section>
      )}

      {isHost && (
        <section
          aria-labelledby="delete-group-heading"
          className="flex flex-col gap-3 rounded-2xl border border-red-400/25 bg-red-950/35 p-5 backdrop-blur-[2px] sm:flex-row sm:items-center sm:justify-between"
        >
          <div>
            <h2
              id="delete-group-heading"
              className="text-sm font-bold text-red-100"
            >
              Delete This Group
            </h2>
            <p className="mt-0.5 text-xs text-red-100/75">
              Permanently removes this room, all member wishlists, and any drawn Secret Santa pairings.
            </p>
          </div>

          <button
            type="button"
            disabled={deleting}
            onClick={() => deleteDialogRef.current?.showModal()}
            className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-red-400/40 bg-red-900/70 px-4 py-2 text-sm font-bold text-red-100 transition-colors hover:bg-red-800 disabled:opacity-60"
          >
            <Trash2 className="h-4 w-4" aria-hidden="true" />
            <span>Delete Group</span>
          </button>

          <dialog
            ref={deleteDialogRef}
            aria-labelledby="delete-dialog-title"
            className="m-auto w-[min(92vw,28rem)] rounded-2xl border border-red-400/40 bg-[#1a0d10] p-6 text-[#fcf9f2] shadow-2xl"
          >
            <h1
              id="delete-dialog-title"
              className="font-display text-2xl font-bold text-[#fcf9f2]"
            >
              Delete &ldquo;{group.name}&rdquo;?
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-red-100/85">
              This action cannot be undone. All {members.length} members and any Secret Santa assignments in this room will be permanently deleted.
            </p>

            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <form method="dialog">
                <button
                  type="submit"
                  autoFocus
                  className="inline-flex min-h-12 w-full items-center justify-center rounded-xl border border-amber-200/30 bg-[#173f2f] px-5 py-2.5 text-sm font-semibold text-amber-100 transition-colors hover:bg-[#1f503c] sm:w-auto"
                >
                  Cancel
                </button>
              </form>
              <button
                type="button"
                onClick={handleConfirmDelete}
                disabled={deleting}
                className="inline-flex min-h-12 items-center justify-center rounded-xl bg-red-700 px-5 py-2.5 text-sm font-bold text-white shadow-md transition-colors hover:bg-red-800 disabled:opacity-65"
              >
                {deleting ? "Deleting…" : "Delete Permanently"}
              </button>
            </div>
          </dialog>
        </section>
      )}
    </div>
  );
}
