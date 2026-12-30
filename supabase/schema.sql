-- ================================================================
-- बिट्टूची जंगल सफारी (Bittu chi Jangal Safari) — Supabase SQL Schema
-- Run this script in your Supabase Dashboard -> SQL Editor
--
-- Privacy Note:
-- Raw 12-digit IDs are NEVER stored in the cloud. The client hashes
-- the ID locally using SHA-256 (Web Crypto API) and sends only:
--   • id_hash  (64-char hex SHA-256 digest)
--   • id_last4 (last 4 digits for masked display: XXXX-XXXX-1234)
-- ================================================================

-- 1. Users table (progress isolated by SHA-256 id_hash)
create table if not exists public.safari_users (
  id_hash text primary key check (char_length(id_hash) = 64),
  id_last4 text not null check (id_last4 ~ '^[0-9]{4}$'),
  name text not null check (char_length(trim(name)) between 1 and 120),
  dob date not null,
  progress jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  last_login_at timestamptz not null default now()
);

-- 2. Per-round session history logs
create table if not exists public.safari_session_logs (
  id bigserial primary key,
  id_hash text not null references public.safari_users(id_hash) on delete cascade,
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

-- Helpful index for fast per-user history queries (newest first)
create index if not exists idx_safari_session_logs_id_hash_played_at
  on public.safari_session_logs (id_hash, played_at desc);

-- ================================================================
-- Row Level Security (RLS)
-- Safe policies enabling the browser app to read/insert/update
-- using the public anon key without exposing DELETE operations.
--
-- Note for larger/public multi-school deployments: consider routing
-- lookups through a Supabase Edge Function or adding Supabase Auth
-- so queries are scoped to a signed session token.
-- ================================================================
alter table public.safari_users enable row level security;
alter table public.safari_session_logs enable row level security;

-- Drop existing policies safely if re-running the script
drop policy if exists "safari_users_select_anon" on public.safari_users;
drop policy if exists "safari_users_insert_anon" on public.safari_users;
drop policy if exists "safari_users_update_anon" on public.safari_users;

drop policy if exists "safari_session_logs_select_anon" on public.safari_session_logs;
drop policy if exists "safari_session_logs_insert_anon" on public.safari_session_logs;

-- safari_users policies
create policy "safari_users_select_anon"
  on public.safari_users
  for select
  to anon
  using (char_length(id_hash) = 64);

create policy "safari_users_insert_anon"
  on public.safari_users
  for insert
  to anon
  with check (char_length(id_hash) = 64 and id_last4 ~ '^[0-9]{4}$');

create policy "safari_users_update_anon"
  on public.safari_users
  for update
  to anon
  using (char_length(id_hash) = 64)
  with check (char_length(id_hash) = 64 and id_last4 ~ '^[0-9]{4}$');

-- safari_session_logs policies (append-only from client; no update/delete)
create policy "safari_session_logs_select_anon"
  on public.safari_session_logs
  for select
  to anon
  using (char_length(id_hash) = 64);

create policy "safari_session_logs_insert_anon"
  on public.safari_session_logs
  for insert
  to anon
  with check (char_length(id_hash) = 64);
