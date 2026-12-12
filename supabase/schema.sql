create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  full_name text,
  avatar_url text,
  updated_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url, updated_at)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name'),
    new.raw_user_meta_data ->> 'avatar_url',
    now()
  )
  on conflict (id) do update
  set
    email = excluded.email,
    full_name = coalesce(excluded.full_name, public.profiles.full_name),
    avatar_url = coalesce(excluded.avatar_url, public.profiles.avatar_url),
    updated_at = now();

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert or update on auth.users
  for each row execute procedure public.handle_new_user();

create table if not exists public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) between 2 and 80),
  description text default '',
  invite_code text not null unique,
  host_id uuid not null references public.profiles (id) on delete cascade,
  budget text default '',
  exchange_date date,
  wishlist_deadline date,
  status text not null default 'lobby' check (status in ('lobby', 'started')),
  created_at timestamptz not null default now(),
  started_at timestamptz
);

create table if not exists public.group_members (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  display_name text not null check (char_length(trim(display_name)) between 1 and 60),
  wishlist_note text not null default '',
  joined_at timestamptz not null default now(),
  unique (group_id, user_id)
);

create table if not exists public.exclusions (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  giver_id uuid not null references public.profiles (id) on delete cascade,
  blocked_receiver_id uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  check (giver_id <> blocked_receiver_id),
  unique (group_id, giver_id, blocked_receiver_id)
);

create table if not exists public.assignments (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  giver_id uuid not null references public.profiles (id) on delete cascade,
  receiver_id uuid not null references public.profiles (id) on delete cascade,
  revealed_at timestamptz,
  created_at timestamptz not null default now(),
  check (giver_id <> receiver_id),
  unique (group_id, giver_id),
  unique (group_id, receiver_id)
);

create index if not exists idx_group_members_group_id on public.group_members (group_id);
create index if not exists idx_group_members_user_id on public.group_members (user_id);
create index if not exists idx_exclusions_group_id on public.exclusions (group_id);
create index if not exists idx_assignments_group_giver on public.assignments (group_id, giver_id);

create or replace function public.is_group_member(p_group_id uuid, p_user_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.group_members gm
    where gm.group_id = p_group_id
      and gm.user_id = p_user_id
  );
$$;

create or replace function public.is_group_host(p_group_id uuid, p_user_id uuid)
returns boolean
language sql
security definer
stable
set search_path = public
as $$
  select exists (
    select 1
    from public.groups g
    where g.id = p_group_id
      and g.host_id = p_user_id
  );
$$;

alter table public.profiles enable row level security;
alter table public.groups enable row level security;
alter table public.group_members enable row level security;
alter table public.exclusions enable row level security;
alter table public.assignments enable row level security;

drop policy if exists "profiles_select_authenticated" on public.profiles;
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "groups_select_member_or_host" on public.groups;
create policy "groups_select_member_or_host"
  on public.groups for select
  to authenticated
  using (host_id = auth.uid() or public.is_group_member(id, auth.uid()));

drop policy if exists "groups_insert_host" on public.groups;
create policy "groups_insert_host"
  on public.groups for insert
  to authenticated
  with check (host_id = auth.uid());

drop policy if exists "groups_update_host" on public.groups;
create policy "groups_update_host"
  on public.groups for update
  to authenticated
  using (host_id = auth.uid())
  with check (host_id = auth.uid());

drop policy if exists "group_members_select_same_group" on public.group_members;
create policy "group_members_select_same_group"
  on public.group_members for select
  to authenticated
  using (public.is_group_member(group_id, auth.uid()) or public.is_group_host(group_id, auth.uid()));

drop policy if exists "group_members_insert_self_in_lobby" on public.group_members;
create policy "group_members_insert_self_in_lobby"
  on public.group_members for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and exists (
      select 1 from public.groups g
      where g.id = group_id and g.status = 'lobby'
    )
  );

drop policy if exists "group_members_update_self" on public.group_members;
create policy "group_members_update_self"
  on public.group_members for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

drop policy if exists "exclusions_host_select" on public.exclusions;
create policy "exclusions_host_select"
  on public.exclusions for select
  to authenticated
  using (public.is_group_host(group_id, auth.uid()));

drop policy if exists "exclusions_host_insert" on public.exclusions;
create policy "exclusions_host_insert"
  on public.exclusions for insert
  to authenticated
  with check (
    public.is_group_host(group_id, auth.uid())
    and exists (
      select 1 from public.groups g
      where g.id = group_id and g.status = 'lobby'
    )
  );

drop policy if exists "exclusions_host_delete" on public.exclusions;
create policy "exclusions_host_delete"
  on public.exclusions for delete
  to authenticated
  using (
    public.is_group_host(group_id, auth.uid())
    and exists (
      select 1 from public.groups g
      where g.id = group_id and g.status = 'lobby'
    )
  );

drop policy if exists "assignments_select_giver_only" on public.assignments;
create policy "assignments_select_giver_only"
  on public.assignments for select
  to authenticated
  using (auth.uid() = giver_id);

drop policy if exists "assignments_update_reveal_own" on public.assignments;
create policy "assignments_update_reveal_own"
  on public.assignments for update
  to authenticated
  using (auth.uid() = giver_id)
  with check (auth.uid() = giver_id);

create or replace function public.commit_secret_santa_assignments(
  p_group_id uuid,
  p_host_id uuid,
  p_pairs jsonb
)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_status text;
  v_host uuid;
  v_member_count int;
  v_pair_count int;
begin
  select status, host_id
  into v_status, v_host
  from public.groups
  where id = p_group_id
  for update;

  if not found then
    raise exception 'Group not found';
  end if;

  if v_host <> p_host_id then
    raise exception 'Only the group host can start Secret Santa';
  end if;

  if v_status <> 'lobby' then
    raise exception 'Secret Santa has already started for this group';
  end if;

  select count(*) into v_member_count
  from public.group_members
  where group_id = p_group_id;

  select count(*) into v_pair_count
  from jsonb_array_elements(p_pairs);

  if v_member_count < 2 or v_pair_count <> v_member_count then
    raise exception 'Assignment count does not match group member count';
  end if;

  insert into public.assignments (group_id, giver_id, receiver_id)
  select
    p_group_id,
    x.giver_id,
    x.receiver_id
  from jsonb_to_recordset(p_pairs) as x(giver_id uuid, receiver_id uuid);

  update public.groups
  set status = 'started',
      started_at = now()
  where id = p_group_id;
end;
$$;

do $$
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    alter publication supabase_realtime add table public.groups;
    alter publication supabase_realtime add table public.group_members;
  end if;
exception
  when duplicate_object then null;
end;
$$;
