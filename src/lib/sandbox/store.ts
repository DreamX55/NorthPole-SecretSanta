import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { randomUUID } from "node:crypto";
import { getSupabasePublicEnv } from "@/lib/supabase/env";
import { DUMMY_PRESET_ACCOUNTS } from "@/lib/sandbox/presets";
import type {
  GroupExclusion,
  GroupMember,
  Profile,
  SecretSantaGroup,
} from "@/lib/types";

export const SANDBOX_COOKIE_NAME = "santa_sandbox_uid";

export interface SandboxAssignment {
  id: string;
  group_id: string;
  giver_id: string;
  receiver_id: string;
  revealed_at: string | null;
  created_at: string;
}

export type EmailNotificationKind =
  | "game_started"
  | "wishlist_updated"
  | "room_created"
  | "room_updated"
  | "room_deleted";

export interface SandboxEmailLog {
  id: string;
  kind: EmailNotificationKind;
  groupId: string;
  toEmail: string;
  subject: string;
  text: string;
  roomUrl: string;
  createdAt: string;
}

export interface SandboxDatabase {
  profiles: Profile[];
  groups: SecretSantaGroup[];
  group_members: GroupMember[];
  exclusions: GroupExclusion[];
  assignments: SandboxAssignment[];
  emails: SandboxEmailLog[];
}

export function isSandboxMode(): boolean {
  if (process.env.VERCEL === "1") {
    return false;
  }
  const { isConfigured } = getSupabasePublicEnv();
  if (isConfigured) {
    return false;
  }
  return (
    process.env.NODE_ENV !== "production" ||
    process.env.LOCAL_SANDBOX_MODE === "true"
  );
}

function getSandboxDbPath(): string {
  return join(process.cwd(), ".local-sandbox", "db.json");
}

function createInitialDatabase(): SandboxDatabase {
  const now = new Date().toISOString();
  const demoGroupId = "22222222-2222-4222-8222-222222222201";

  const profiles: Profile[] = DUMMY_PRESET_ACCOUNTS.map((preset) => ({
    id: preset.id,
    email: preset.email,
    full_name: preset.full_name,
    avatar_url: null,
  }));

  const groups: SecretSantaGroup[] = [
    {
      id: demoGroupId,
      name: "Church Youth Demo",
      description:
        "Pre-loaded sandbox room so you can test exclusions, starting the draw, and switching dummy Gmail accounts.",
      invite_code: "NOEL-DEMO",
      host_id: DUMMY_PRESET_ACCOUNTS[0].id,
      budget: "₹500",
      exchange_date: "2026-12-24",
      status: "lobby",
      created_at: now,
      started_at: null,
    },
  ];

  const wishlistByEmail: Record<string, string> = {
    "jonath.host@gmail.com": "Pour-over coffee beans or guitar strings",
    "alice.santa@gmail.com": "Scented candles and mystery paperbacks",
    "bob.santa@gmail.com": "Board games or dark chocolate",
    "charlie.santa@gmail.com": "Insulated travel mug",
    "diana.santa@gmail.com": "Sketchbook and fine-liner pens",
  };

  const group_members: GroupMember[] = DUMMY_PRESET_ACCOUNTS.map((preset) => ({
    id: randomUUID(),
    group_id: demoGroupId,
    user_id: preset.id,
    display_name: preset.full_name,
    wishlist_note: wishlistByEmail[preset.email] ?? "",
    joined_at: now,
  }));

  return {
    profiles,
    groups,
    group_members,
    exclusions: [],
    assignments: [],
    emails: [],
  };
}

export function readSandboxDb(): SandboxDatabase {
  const dbPath = getSandboxDbPath();
  if (!existsSync(dbPath)) {
    const initial = createInitialDatabase();
    writeSandboxDb(initial);
    return initial;
  }

  try {
    const raw = readFileSync(dbPath, "utf8");
    const parsed = JSON.parse(raw) as Partial<SandboxDatabase>;
    return {
      profiles: parsed.profiles ?? [],
      groups: parsed.groups ?? [],
      group_members: parsed.group_members ?? [],
      exclusions: parsed.exclusions ?? [],
      assignments: parsed.assignments ?? [],
      emails: parsed.emails ?? [],
    };
  } catch {
    const initial = createInitialDatabase();
    writeSandboxDb(initial);
    return initial;
  }
}

export function appendSandboxEmails(
  entries: Omit<SandboxEmailLog, "id" | "createdAt">[]
): void {
  if (entries.length === 0) return;
  const db = readSandboxDb();
  const now = new Date().toISOString();
  for (const entry of entries) {
    db.emails.push({
      ...entry,
      id: randomUUID(),
      createdAt: now,
    });
  }
  writeSandboxDb(db);
}

export function writeSandboxDb(db: SandboxDatabase): void {
  const dbPath = getSandboxDbPath();
  mkdirSync(join(process.cwd(), ".local-sandbox"), { recursive: true });
  writeFileSync(dbPath, JSON.stringify(db, null, 2), "utf8");
}

export function resetSandboxDb(): SandboxDatabase {
  const initial = createInitialDatabase();
  writeSandboxDb(initial);
  return initial;
}

export function upsertSandboxUser(email: string, fullName?: string): Profile {
  const normalizedEmail = email.trim().toLowerCase();
  const db = readSandboxDb();

  const existing = db.profiles.find(
    (p) => p.email.toLowerCase() === normalizedEmail
  );

  if (existing) {
    if (fullName?.trim()) {
      existing.full_name = fullName.trim().slice(0, 60);
      writeSandboxDb(db);
    }
    return existing;
  }

  const created: Profile = {
    id: randomUUID(),
    email: normalizedEmail,
    full_name:
      fullName?.trim().slice(0, 60) || normalizedEmail.split("@")[0] || "Friend",
    avatar_url: null,
  };

  db.profiles.push(created);
  writeSandboxDb(db);
  return created;
}
