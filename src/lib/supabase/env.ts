export function getSupabasePublicEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

  const isConfigured =
    Boolean(url) &&
    Boolean(anonKey) &&
    !url.includes("your-project-ref") &&
    !anonKey.includes("your-anon-key");

  return { url, anonKey, isConfigured };
}

export function getSupabaseServiceRoleKey(): string {
  return process.env.SUPABASE_SERVICE_ROLE_KEY ?? "";
}
