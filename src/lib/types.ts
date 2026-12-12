export type GroupStatus = "lobby" | "started";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
}

export interface SecretSantaGroup {
  id: string;
  name: string;
  description: string;
  invite_code: string;
  host_id: string;
  budget: string;
  exchange_date: string | null;
  wishlist_deadline?: string | null;
  status: GroupStatus;
  created_at: string;
  started_at: string | null;
}

export interface GroupMember {
  id: string;
  group_id: string;
  user_id: string;
  display_name: string;
  wishlist_note: string;
  joined_at: string;
  profile?: Pick<Profile, "email" | "avatar_url"> | null;
}

export interface GroupExclusion {
  id: string;
  group_id: string;
  giver_id: string;
  blocked_receiver_id: string;
  created_at: string;
}

export interface RevealedMatch {
  assignmentId: string;
  receiverId: string;
  receiverName: string;
  receiverWishlist: string;
  receiverAvatarUrl: string | null;
  revealedAt: string | null;
}
