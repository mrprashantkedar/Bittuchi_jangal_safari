-- Bittu chi Jangal Safari — Supabase schema
-- Run in Supabase Dashboard -> SQL Editor.
-- Cloud profile fields are scoped to the current Supabase Auth user.
-- The browser uses an anonymous Auth session; no service-role key is used.

create table if not exists public.safari_users (
  owner_id uuid not null references auth.users(id) on delete cascade,
  id_hash text not null check (id_hash ~ '^[0-9a-f]{64}$'),
  id_last4 text not null check (id_last4 ~ '^[0-9]{4}$'),
  name text not null check (char_length(trim(name)) between 1 and 120),
  dob date not null,
  progress jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  last_login_at timestamptz not null default now(),
  primary key (owner_id, id_hash)
);

create table if not exists public.safari_session_logs (
  id bigserial primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  id_hash text not null check (id_hash ~ '^[0-9a-f]{64}$'),
  played_at timestamptz not null default now(),
  section_name text not null,
  speed_level int not null check (speed_level between 1 and 5),
  mode text not null,
  total_tries int not null check (total_tries >= 0),
  correct_count int not null check (correct_count >= 0),
  fail_count int not null check (fail_count >= 0),
  score int not null check (score >= 0),
  stars_earned int not null check (stars_earned between 0 and 3),
  result text not null check (result in ('WIN', 'GAME_OVER')),
  duration_seconds int not null default 0 check (duration_seconds >= 0)
);

create index if not exists idx_safari_session_logs_owner_user_played_at
  on public.safari_session_logs (owner_id, id_hash, played_at desc);

alter table public.safari_users enable row level security;
alter table public.safari_session_logs enable row level security;

-- Remove the broad anonymous policies from the earlier schema if present.
drop policy if exists "safari_users_select_anon" on public.safari_users;
drop policy if exists "safari_users_insert_anon" on public.safari_users;
drop policy if exists "safari_users_update_anon" on public.safari_users;
drop policy if exists "safari_session_logs_select_anon" on public.safari_session_logs;
drop policy if exists "safari_session_logs_insert_anon" on public.safari_session_logs;
drop policy if exists "safari_users_owner_select" on public.safari_users;
drop policy if exists "safari_users_owner_insert" on public.safari_users;
drop policy if exists "safari_users_owner_update" on public.safari_users;
drop policy if exists "safari_session_logs_owner_select" on public.safari_session_logs;
drop policy if exists "safari_session_logs_owner_insert" on public.safari_session_logs;

revoke all on public.safari_users from anon;
revoke all on public.safari_session_logs from anon;
grant select, insert, update on public.safari_users to authenticated;
grant select, insert on public.safari_session_logs to authenticated;
grant usage, select on sequence public.safari_session_logs_id_seq to authenticated;

create policy "safari_users_owner_select"
  on public.safari_users for select to authenticated
  using (owner_id = (select auth.uid()));
create policy "safari_users_owner_insert"
  on public.safari_users for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy "safari_users_owner_update"
  on public.safari_users for update to authenticated
  using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));

create policy "safari_session_logs_owner_select"
  on public.safari_session_logs for select to authenticated
  using (owner_id = (select auth.uid()));
create policy "safari_session_logs_owner_insert"
  on public.safari_session_logs for insert to authenticated
  with check (owner_id = (select auth.uid()));
