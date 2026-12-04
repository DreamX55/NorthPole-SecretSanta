import { cache } from "react";
import { cookies } from "next/headers";
import { randomUUID } from "node:crypto";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { createAdminSupabaseClient } from "@/lib/supabase/admin";
import { ensureUserProfile } from "@/lib/supabase/profile";
import { generateInviteCode } from "@/lib/invite-code";
import { generateSecretSantaPairs } from "@/lib/secret-santa";
import {
  notifyGameStarted,
  type EmailNotificationSummary,
} from "@/lib/notifications/email";
import {
  isSandboxMode,
  readSandboxDb,
  SANDBOX_COOKIE_NAME,
  writeSandboxDb,
} from "@/lib/sandbox/store";
import type {
  GroupExclusion,
  GroupMember,
  RevealedMatch,
  SecretSantaGroup,
} from "@/lib/types";

export interface SessionUser {
  id: string;
  email: string;
  fullName: string;
  avatarUrl: string | null;
  isSandbox: boolean;
}

export class StoreError extends Error {
  status: number;

  constructor(message: string, status = 400) {
    super(message);
    this.status = status;
  }
}

export const getCurrentUser = cache(async (): Promise<SessionUser | null> => {
  if (isSandboxMode()) {
    const cookieStore = await cookies();
    const uid = cookieStore.get(SANDBOX_COOKIE_NAME)?.value;
    if (!uid) {
      return null;
    }

    const db = readSandboxDb();
    const profile = db.profiles.find((p) => p.id === uid);
    if (!profile) {
      return null;
    }

    return {
      id: profile.id,
      email: profile.email,
      fullName: profile.full_name ?? profile.email.split("@")[0] ?? "Friend",
      avatarUrl: profile.avatar_url,
      isSandbox: true,
    };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return null;
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return null;
  }

  return {
    id: user.id,
    email: user.email ?? "",
    fullName:
      (user.user_metadata?.full_name as string | undefined) ??
      (user.user_metadata?.name as string | undefined) ??
      user.email?.split("@")[0] ??
      "Friend",
    avatarUrl:
      (user.user_metadata?.avatar_url as string | undefined) ??
      (user.user_metadata?.picture as string | undefined) ??
      null,
    isSandbox: false,
  };
});

export async function listUserGroups(userId: string): Promise<SecretSantaGroup[]> {
  if (isSandboxMode()) {
    const db = readSandboxDb();
    const joinedGroupIds = new Set(
      db.group_members.filter((m) => m.user_id === userId).map((m) => m.group_id)
    );
    return db.groups
      .filter((g) => joinedGroupIds.has(g.id) || g.host_id === userId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at));
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return [];
  }

  interface MembershipRow {
    groups: SecretSantaGroup | SecretSantaGroup[] | null;
  }

  const { data } = await supabase
    .from("group_members")
    .select(
      "groups ( id, name, description, invite_code, host_id, budget, exchange_date, status, created_at, started_at )"
    )
    .eq("user_id", userId)
    .order("joined_at", { ascending: false });

  return ((data ?? []) as MembershipRow[])
    .map((row) => (Array.isArray(row.groups) ? row.groups[0] : row.groups))
    .filter((g): g is SecretSantaGroup => Boolean(g));
}

export async function createGroupForUser(input: {
  user: SessionUser;
  name: string;
  description?: string;
  budget?: string;
  exchangeDate?: string;
  hostDisplayName: string;
  hostWishlist?: string;
}): Promise<SecretSantaGroup> {
  if (isSandboxMode()) {
    const db = readSandboxDb();
    const existingCodes = new Set(db.groups.map((g) => g.invite_code));
    let inviteCode = generateInviteCode();
    while (existingCodes.has(inviteCode)) {
      inviteCode = generateInviteCode();
    }

    const now = new Date().toISOString();
    const group: SecretSantaGroup = {
      id: randomUUID(),
      name: input.name,
      description: (input.description ?? "").trim().slice(0, 300),
      invite_code: inviteCode,
      host_id: input.user.id,
      budget: (input.budget ?? "").trim().slice(0, 60),
      exchange_date: input.exchangeDate || null,
      status: "lobby",
      created_at: now,
      started_at: null,
    };

    const member: GroupMember = {
      id: randomUUID(),
      group_id: group.id,
      user_id: input.user.id,
      display_name: input.hostDisplayName,
      wishlist_note: (input.hostWishlist ?? "").trim().slice(0, 400),
      joined_at: now,
    };

    db.groups.push(group);
    db.group_members.push(member);
    writeSandboxDb(db);
    return group;
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    throw new StoreError("Supabase is not configured.", 500);
  }
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();
  if (!authUser) {
    throw new StoreError("Authentication required.", 401);
  }

  const admin = createAdminSupabaseClient();
  await ensureUserProfile(admin, authUser);

  let createdGroup: SecretSantaGroup | null = null;
  let lastError = "Could not generate unique invite code.";

  for (let attempt = 0; attempt < 5; attempt++) {
    const inviteCode = generateInviteCode();
    const { data, error } = await admin
      .from("groups")
      .insert({
        name: input.name,
        description: (input.description ?? "").trim().slice(0, 300),
        invite_code: inviteCode,
        host_id: authUser.id,
        budget: (input.budget ?? "").trim().slice(0, 60),
        exchange_date: input.exchangeDate || null,
        status: "lobby",
      })
      .select("*")
      .single();

    if (!error && data) {
      createdGroup = data as SecretSantaGroup;
      break;
    }
    lastError = error?.message ?? lastError;
  }

  if (!createdGroup) {
    throw new StoreError(lastError, 500);
  }

  const { error: memberError } = await admin.from("group_members").insert({
    group_id: createdGroup.id,
    user_id: authUser.id,
    display_name: input.hostDisplayName,
    wishlist_note: (input.hostWishlist ?? "").trim().slice(0, 400),
  });

  if (memberError) {
    await admin.from("groups").delete().eq("id", createdGroup.id);
    throw new StoreError(memberError.message, 500);
  }

  return createdGroup;
}

export async function getJoinPreviewByCode(
  inviteCode: string,
  userId: string | null
): Promise<{
  group: SecretSantaGroup;
  memberCount: number;
  hostName: string | null;
  existingMembership: { display_name: string; wishlist_note: string } | null;
} | null> {
  const normalized = inviteCode.trim().toUpperCase();

  if (isSandboxMode()) {
    const db = readSandboxDb();
    const group = db.groups.find(
      (g) => g.invite_code.toUpperCase() === normalized
    );
    if (!group) {
      return null;
    }

    const members = db.group_members.filter((m) => m.group_id === group.id);
    const hostProfile = db.profiles.find((p) => p.id === group.host_id);
    const existing = userId
      ? members.find((m) => m.user_id === userId) ?? null
      : null;

    return {
      group,
      memberCount: members.length,
      hostName: hostProfile?.full_name ?? null,
      existingMembership: existing
        ? {
            display_name: existing.display_name,
            wishlist_note: existing.wishlist_note,
          }
        : null,
    };
  }

  const admin = createAdminSupabaseClient();
  const { data: group } = await admin
    .from("groups")
    .select("*")
    .ilike("invite_code", normalized)
    .maybeSingle();

  if (!group) {
    return null;
  }

  const [{ count }, { data: hostProfile }, memberLookup] = await Promise.all([
    admin
      .from("group_members")
      .select("id", { count: "exact", head: true })
      .eq("group_id", group.id),
    admin
      .from("profiles")
      .select("full_name")
      .eq("id", group.host_id)
      .maybeSingle(),
    userId
      ? admin
          .from("group_members")
          .select("display_name, wishlist_note")
          .eq("group_id", group.id)
          .eq("user_id", userId)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const existingMembership = memberLookup.data ?? null;

  return {
    group: group as SecretSantaGroup,
    memberCount: count ?? 0,
    hostName: hostProfile?.full_name ?? null,
    existingMembership,
  };
}

export async function getGroupRoomData(
  groupId: string,
  userId: string
): Promise<{
  group: SecretSantaGroup;
  members: GroupMember[];
  exclusions: GroupExclusion[];
  myMatch: RevealedMatch | null;
  isMember: boolean;
  isHost: boolean;
} | null> {
  if (isSandboxMode()) {
    const db = readSandboxDb();
    const group = db.groups.find((g) => g.id === groupId);
    if (!group) {
      return null;
    }

    const members: GroupMember[] = db.group_members
      .filter((m) => m.group_id === groupId)
      .sort((a, b) => a.joined_at.localeCompare(b.joined_at))
      .map((m) => {
        const profile = db.profiles.find((p) => p.id === m.user_id);
        return {
          ...m,
          profile: profile
            ? { email: "", avatar_url: profile.avatar_url }
            : null,
        };
      });

    const isMember = members.some((m) => m.user_id === userId);
    const isHost = group.host_id === userId;
    const exclusions = isHost
      ? db.exclusions.filter((e) => e.group_id === groupId)
      : [];

    let myMatch: RevealedMatch | null = null;
    if (group.status === "started") {
      const assignment = db.assignments.find(
        (a) => a.group_id === groupId && a.giver_id === userId
      );
      if (assignment) {
        const receiver = members.find(
          (m) => m.user_id === assignment.receiver_id
        );
        myMatch = {
          assignmentId: assignment.id,
          receiverId: assignment.receiver_id,
          receiverName: receiver?.display_name ?? "Your Secret Santa Match",
          receiverWishlist: receiver?.wishlist_note ?? "",
          receiverAvatarUrl: receiver?.profile?.avatar_url ?? null,
          revealedAt: assignment.revealed_at,
        };
      }
    }

    return { group, members, exclusions, myMatch, isMember, isHost };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    return null;
  }

  const admin = createAdminSupabaseClient();

  interface RawMemberRow {
    id: string;
    group_id: string;
    user_id: string;
    display_name: string;
    wishlist_note: string;
    joined_at: string;
    profiles:
      | { avatar_url: string | null }
      | { avatar_url: string | null }[]
      | null;
  }

  const [
    { data: group },
    { data: rawMembers },
    { data: myAssignment },
  ] = await Promise.all([
    admin.from("groups").select("*").eq("id", groupId).maybeSingle(),
    admin
      .from("group_members")
      .select(
        "id, group_id, user_id, display_name, wishlist_note, joined_at, profiles(avatar_url)"
      )
      .eq("group_id", groupId)
      .order("joined_at", { ascending: true }),
    supabase
      .from("assignments")
      .select("id, receiver_id, revealed_at")
      .eq("group_id", groupId)
      .eq("giver_id", userId)
      .maybeSingle(),
  ]);

  if (!group) {
    return null;
  }

  const members: GroupMember[] = ((rawMembers ?? []) as RawMemberRow[]).map(
    (m) => {
      const profileObj = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
      return {
        id: m.id,
        group_id: m.group_id,
        user_id: m.user_id,
        display_name: m.display_name,
        wishlist_note: m.wishlist_note,
        joined_at: m.joined_at,
        profile: profileObj
          ? { email: "", avatar_url: profileObj.avatar_url }
          : null,
      };
    }
  );

  const isMember = members.some((m) => m.user_id === userId);
  const isHost = group.host_id === userId;

  let exclusions: GroupExclusion[] = [];
  if (isHost && group.status === "lobby") {
    const { data: hostExclusions } = await admin
      .from("exclusions")
      .select("*")
      .eq("group_id", groupId)
      .order("created_at", { ascending: true });
    exclusions = (hostExclusions ?? []) as GroupExclusion[];
  }

  let myMatch: RevealedMatch | null = null;
  if (group.status === "started" && myAssignment) {
    const receiverMember = members.find(
      (m) => m.user_id === myAssignment.receiver_id
    );
    myMatch = {
      assignmentId: myAssignment.id,
      receiverId: myAssignment.receiver_id,
      receiverName: receiverMember?.display_name ?? "Your Secret Santa Match",
      receiverWishlist: receiverMember?.wishlist_note ?? "",
      receiverAvatarUrl: receiverMember?.profile?.avatar_url ?? null,
      revealedAt: myAssignment.revealed_at,
    };
  }

  return {
    group: group as SecretSantaGroup,
    members,
    exclusions,
    myMatch,
    isMember,
    isHost,
  };
}

export async function joinOrUpdateMember(input: {
  groupId: string;
  user: SessionUser;
  displayName: string;
  wishlistNote: string;
}): Promise<{ member: GroupMember; created: boolean }> {
  if (isSandboxMode()) {
    const db = readSandboxDb();
    const group = db.groups.find((g) => g.id === input.groupId);
    if (!group) {
      throw new StoreError("Group not found.", 404);
    }

    const existing = db.group_members.find(
      (m) => m.group_id === input.groupId && m.user_id === input.user.id
    );

    if (!existing && group.status !== "lobby") {
      throw new StoreError(
        "This Secret Santa group has already started and is locked.",
        409
      );
    }

    if (existing) {
      existing.display_name = input.displayName;
      existing.wishlist_note = input.wishlistNote;
      writeSandboxDb(db);
      return { member: existing, created: false };
    }

    const member: GroupMember = {
      id: randomUUID(),
      group_id: input.groupId,
      user_id: input.user.id,
      display_name: input.displayName,
      wishlist_note: input.wishlistNote,
      joined_at: new Date().toISOString(),
    };
    db.group_members.push(member);
    writeSandboxDb(db);
    return { member, created: true };
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    throw new StoreError("Supabase is not configured.", 500);
  }
  const {
    data: { user: authUser },
  } = await supabase.auth.getUser();
  if (!authUser) {
    throw new StoreError("Authentication required.", 401);
  }

  const admin = createAdminSupabaseClient();
  await ensureUserProfile(admin, authUser);

  const { data: group, error: groupError } = await admin
    .from("groups")
    .select("id, status")
    .eq("id", input.groupId)
    .single();

  if (groupError || !group) {
    throw new StoreError("Group not found.", 404);
  }

  const { data: existingMember } = await admin
    .from("group_members")
    .select("id")
    .eq("group_id", input.groupId)
    .eq("user_id", authUser.id)
    .maybeSingle();

  if (!existingMember && group.status !== "lobby") {
    throw new StoreError(
      "This Secret Santa group has already started and is locked.",
      409
    );
  }

  const { data: member, error: upsertError } = await admin
    .from("group_members")
    .upsert(
      {
        group_id: input.groupId,
        user_id: authUser.id,
        display_name: input.displayName,
        wishlist_note: input.wishlistNote,
      },
      { onConflict: "group_id,user_id" }
    )
    .select("*")
    .single();

  if (upsertError || !member) {
    throw new StoreError(upsertError?.message ?? "Could not save member.", 500);
  }

  return { member: member as GroupMember, created: !existingMember };
}

export async function addGroupExclusion(input: {
  groupId: string;
  hostId: string;
  giverId: string;
  blockedReceiverId: string;
  mutual: boolean;
}): Promise<GroupExclusion[]> {
  if (input.giverId === input.blockedReceiverId) {
    throw new StoreError("Choose two distinct members for an exclusion rule.", 400);
  }

  if (isSandboxMode()) {
    const db = readSandboxDb();
    const group = db.groups.find((g) => g.id === input.groupId);
    if (!group) throw new StoreError("Group not found.", 404);
    if (group.host_id !== input.hostId) {
      throw new StoreError("Only the group host can manage exclusions.", 403);
    }
    if (group.status !== "lobby") {
      throw new StoreError(
        "Exclusions cannot be modified after Secret Santa has started.",
        409
      );
    }

    const memberIds = new Set(
      db.group_members
        .filter((m) => m.group_id === input.groupId)
        .map((m) => m.user_id)
    );
    if (!memberIds.has(input.giverId) || !memberIds.has(input.blockedReceiverId)) {
      throw new StoreError(
        "Both selected users must be members of this group.",
        400
      );
    }

    const pairsToAdd = [
      { giver_id: input.giverId, blocked_receiver_id: input.blockedReceiverId },
    ];
    if (input.mutual) {
      pairsToAdd.push({
        giver_id: input.blockedReceiverId,
        blocked_receiver_id: input.giverId,
      });
    }

    const added: GroupExclusion[] = [];
    for (const pair of pairsToAdd) {
      const exists = db.exclusions.find(
        (e) =>
          e.group_id === input.groupId &&
          e.giver_id === pair.giver_id &&
          e.blocked_receiver_id === pair.blocked_receiver_id
      );
      if (!exists) {
        const created: GroupExclusion = {
          id: randomUUID(),
          group_id: input.groupId,
          giver_id: pair.giver_id,
          blocked_receiver_id: pair.blocked_receiver_id,
          created_at: new Date().toISOString(),
        };
        db.exclusions.push(created);
        added.push(created);
      } else {
        added.push(exists);
      }
    }

    writeSandboxDb(db);
    return added;
  }

  const admin = createAdminSupabaseClient();
  const { data: group, error: groupError } = await admin
    .from("groups")
    .select("id, host_id, status")
    .eq("id", input.groupId)
    .single();

  if (groupError || !group) throw new StoreError("Group not found.", 404);
  if (group.host_id !== input.hostId) {
    throw new StoreError("Only the group host can manage exclusions.", 403);
  }
  if (group.status !== "lobby") {
    throw new StoreError(
      "Exclusions cannot be modified after Secret Santa has started.",
      409
    );
  }

  const { data: members } = await admin
    .from("group_members")
    .select("user_id")
    .eq("group_id", input.groupId)
    .in("user_id", [input.giverId, input.blockedReceiverId]);

  if (!members || members.length < 2) {
    throw new StoreError(
      "Both selected users must be members of this group.",
      400
    );
  }

  const rows = [
    {
      group_id: input.groupId,
      giver_id: input.giverId,
      blocked_receiver_id: input.blockedReceiverId,
    },
  ];
  if (input.mutual) {
    rows.push({
      group_id: input.groupId,
      giver_id: input.blockedReceiverId,
      blocked_receiver_id: input.giverId,
    });
  }

  const { data, error } = await admin
    .from("exclusions")
    .upsert(rows, { onConflict: "group_id,giver_id,blocked_receiver_id" })
    .select("*");

  if (error) throw new StoreError(error.message, 500);
  return (data ?? []) as GroupExclusion[];
}

export async function deleteGroupExclusion(input: {
  groupId: string;
  hostId: string;
  exclusionId: string;
  removeMirror: boolean;
}): Promise<void> {
  if (isSandboxMode()) {
    const db = readSandboxDb();
    const group = db.groups.find((g) => g.id === input.groupId);
    if (!group) throw new StoreError("Group not found.", 404);
    if (group.host_id !== input.hostId) {
      throw new StoreError("Only the group host can manage exclusions.", 403);
    }
    if (group.status !== "lobby") {
      throw new StoreError(
        "Exclusions cannot be modified after Secret Santa has started.",
        409
      );
    }

    const existing = db.exclusions.find(
      (e) => e.id === input.exclusionId && e.group_id === input.groupId
    );
    if (!existing) throw new StoreError("Exclusion rule not found.", 404);

    db.exclusions = db.exclusions.filter((e) => {
      if (e.id === input.exclusionId) return false;
      if (
        input.removeMirror &&
        e.group_id === input.groupId &&
        e.giver_id === existing.blocked_receiver_id &&
        e.blocked_receiver_id === existing.giver_id
      ) {
        return false;
      }
      return true;
    });

    writeSandboxDb(db);
    return;
  }

  const admin = createAdminSupabaseClient();
  const { data: group, error: groupError } = await admin
    .from("groups")
    .select("id, host_id, status")
    .eq("id", input.groupId)
    .single();

  if (groupError || !group) throw new StoreError("Group not found.", 404);
  if (group.host_id !== input.hostId) {
    throw new StoreError("Only the group host can manage exclusions.", 403);
  }
  if (group.status !== "lobby") {
    throw new StoreError(
      "Exclusions cannot be modified after Secret Santa has started.",
      409
    );
  }

  const { data: existing, error: fetchError } = await admin
    .from("exclusions")
    .select("*")
    .eq("id", input.exclusionId)
    .eq("group_id", input.groupId)
    .single();

  if (fetchError || !existing) {
    throw new StoreError("Exclusion rule not found.", 404);
  }

  await admin.from("exclusions").delete().eq("id", input.exclusionId);

  if (input.removeMirror) {
    await admin
      .from("exclusions")
      .delete()
      .eq("group_id", input.groupId)
      .eq("giver_id", existing.blocked_receiver_id)
      .eq("blocked_receiver_id", existing.giver_id);
  }
}

export async function startGroupSecretSanta(input: {
  groupId: string;
  hostId: string;
  appOrigin?: string;
}): Promise<{ assignedCount: number; emailNotifications: EmailNotificationSummary }> {
  if (isSandboxMode()) {
    const db = readSandboxDb();
    const group = db.groups.find((g) => g.id === input.groupId);
    if (!group) throw new StoreError("Group not found.", 404);
    if (group.host_id !== input.hostId) {
      throw new StoreError("Only the group host can start Secret Santa.", 403);
    }
    if (group.status !== "lobby") {
      throw new StoreError(
        "Secret Santa has already been started for this group.",
        409
      );
    }

    const members = db.group_members.filter((m) => m.group_id === input.groupId);
    const exclusions = db.exclusions.filter((e) => e.group_id === input.groupId);

    let pairs;
    try {
      pairs = generateSecretSantaPairs(
        members.map((m) => m.user_id),
        exclusions.map((e) => ({
          giverId: e.giver_id,
          blockedReceiverId: e.blocked_receiver_id,
        }))
      );
    } catch (err) {
      throw new StoreError(
        err instanceof Error
          ? err.message
          : "Failed to generate Secret Santa pairings.",
        400
      );
    }

    const now = new Date().toISOString();
    for (const pair of pairs) {
      db.assignments.push({
        id: randomUUID(),
        group_id: input.groupId,
        giver_id: pair.giverId,
        receiver_id: pair.receiverId,
        revealed_at: null,
        created_at: now,
      });
    }
    group.status = "started";
    group.started_at = now;
    writeSandboxDb(db);
    return {
      assignedCount: pairs.length,
      emailNotifications: {
        configured: false,
        sent: 0,
        failed: 0,
        skipped: members.length,
      },
    };
  }

  const admin = createAdminSupabaseClient();
  const { data: group, error: groupError } = await admin
    .from("groups")
    .select("id, name, host_id, status")
    .eq("id", input.groupId)
    .single();

  if (groupError || !group) throw new StoreError("Group not found.", 404);
  if (group.host_id !== input.hostId) {
    throw new StoreError("Only the group host can start Secret Santa.", 403);
  }
  if (group.status !== "lobby") {
    throw new StoreError(
      "Secret Santa has already been started for this group.",
      409
    );
  }

  interface StartMemberRow {
    user_id: string;
    display_name: string;
    profiles: { email: string } | { email: string }[] | null;
  }

  const [
    { data: members, error: membersError },
    { data: exclusions, error: exclusionsError },
  ] = await Promise.all([
    admin
      .from("group_members")
      .select("user_id, display_name, profiles(email)")
      .eq("group_id", input.groupId),
    admin
      .from("exclusions")
      .select("giver_id, blocked_receiver_id")
      .eq("group_id", input.groupId),
  ]);

  if (membersError || exclusionsError || !members) {
    throw new StoreError("Failed to load group members or exclusions.", 500);
  }

  let pairs;
  try {
    pairs = generateSecretSantaPairs(
      members.map((m) => m.user_id),
      (exclusions ?? []).map((e) => ({
        giverId: e.giver_id,
        blockedReceiverId: e.blocked_receiver_id,
      }))
    );
  } catch (err) {
    throw new StoreError(
      err instanceof Error
        ? err.message
        : "Failed to generate Secret Santa pairings.",
      400
    );
  }

  const rpcPayload = pairs.map((p) => ({
    giver_id: p.giverId,
    receiver_id: p.receiverId,
  }));

  const { error: commitError } = await admin.rpc(
    "commit_secret_santa_assignments",
    {
      p_group_id: input.groupId,
      p_host_id: input.hostId,
      p_pairs: rpcPayload,
    }
  );

  if (commitError) {
    throw new StoreError(commitError.message, 409);
  }

  const recipients = (members as StartMemberRow[]).map((m) => {
    const profileObj = Array.isArray(m.profiles) ? m.profiles[0] : m.profiles;
    return {
      email: profileObj?.email ?? "",
      displayName: m.display_name,
    };
  });

  const origin =
    input.appOrigin ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "https://northpole-secretsanta.vercel.app";

  const emailNotifications = await notifyGameStarted({
    groupId: input.groupId,
    groupName: group.name,
    appOrigin: origin,
    recipients,
  });

  return { assignedCount: pairs.length, emailNotifications };
}

export async function markMatchRevealed(input: {
  groupId: string;
  userId: string;
}): Promise<string | null> {
  if (isSandboxMode()) {
    const db = readSandboxDb();
    const assignment = db.assignments.find(
      (a) => a.group_id === input.groupId && a.giver_id === input.userId
    );
    if (!assignment) return null;
    if (!assignment.revealed_at) {
      assignment.revealed_at = new Date().toISOString();
      writeSandboxDb(db);
    }
    return assignment.revealed_at;
  }

  const supabase = await createServerSupabaseClient();
  if (!supabase) {
    throw new StoreError("Supabase is not configured.", 500);
  }

  const { data, error } = await supabase
    .from("assignments")
    .update({ revealed_at: new Date().toISOString() })
    .eq("group_id", input.groupId)
    .eq("giver_id", input.userId)
    .is("revealed_at", null)
    .select("revealed_at")
    .maybeSingle();

  if (error) throw new StoreError(error.message, 500);
  return data?.revealed_at ?? null;
}

export async function deleteGroupByHost(input: {
  groupId: string;
  hostId: string;
}): Promise<void> {
  if (isSandboxMode()) {
    const db = readSandboxDb();
    const group = db.groups.find((g) => g.id === input.groupId);
    if (!group) throw new StoreError("Group not found.", 404);
    if (group.host_id !== input.hostId) {
      throw new StoreError("Only the group host can delete this group.", 403);
    }

    db.groups = db.groups.filter((g) => g.id !== input.groupId);
    db.group_members = db.group_members.filter((m) => m.group_id !== input.groupId);
    db.exclusions = db.exclusions.filter((e) => e.group_id !== input.groupId);
    db.assignments = db.assignments.filter((a) => a.group_id !== input.groupId);
    writeSandboxDb(db);
    return;
  }

  const admin = createAdminSupabaseClient();
  const { data: group, error: groupError } = await admin
    .from("groups")
    .select("id, host_id")
    .eq("id", input.groupId)
    .maybeSingle();

  if (groupError || !group) throw new StoreError("Group not found.", 404);
  if (group.host_id !== input.hostId) {
    throw new StoreError("Only the group host can delete this group.", 403);
  }

  const { error: deleteError } = await admin
    .from("groups")
    .delete()
    .eq("id", input.groupId);

  if (deleteError) {
    throw new StoreError(deleteError.message, 500);
  }
}
