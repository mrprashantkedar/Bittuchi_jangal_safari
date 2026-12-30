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

-- ================================================================
-- Cross-device 12-digit ID lookup RPCs (SECURITY DEFINER)
-- Keeps table-level RLS strictly owner-scoped while allowing a
-- returning player on ANY device/browser to open their existing
-- account using only their SHA-256 hashed 12-digit ID.
-- ================================================================

create or replace function public.safari_get_user_by_hash(p_id_hash text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.safari_users%rowtype;
begin
  if p_id_hash is null or p_id_hash !~ '^[0-9a-f]{64}$' then
    return null;
  end if;

  select * into v_row
  from public.safari_users
  where id_hash = p_id_hash
  order by last_login_at desc, created_at asc
  limit 1;

  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'id_hash', v_row.id_hash,
    'id_last4', v_row.id_last4,
    'name', v_row.name,
    'dob', v_row.dob,
    'progress', coalesce(v_row.progress, '{}'::jsonb),
    'created_at', v_row.created_at,
    'last_login_at', v_row.last_login_at
  );
end;
$$;

create or replace function public.safari_upsert_user(
  p_id_hash text,
  p_id_last4 text,
  p_name text,
  p_dob date,
  p_progress jsonb default '{}'::jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_existing public.safari_users%rowtype;
  v_inserted public.safari_users%rowtype;
  v_owner uuid;
begin
  if p_id_hash is null or p_id_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid id_hash';
  end if;
  if p_id_last4 is null or p_id_last4 !~ '^[0-9]{4}$' then
    raise exception 'Invalid id_last4';
  end if;

  -- Never overwrite an existing profile or erase progress
  select * into v_existing
  from public.safari_users
  where id_hash = p_id_hash
  order by last_login_at desc, created_at asc
  limit 1;

  if found then
    update public.safari_users
    set last_login_at = now()
    where owner_id = v_existing.owner_id and id_hash = v_existing.id_hash
    returning * into v_existing;

    return jsonb_build_object(
      'id_hash', v_existing.id_hash,
      'id_last4', v_existing.id_last4,
      'name', v_existing.name,
      'dob', v_existing.dob,
      'progress', coalesce(v_existing.progress, '{}'::jsonb),
      'created_at', v_existing.created_at,
      'last_login_at', v_existing.last_login_at
    );
  end if;

  v_owner := auth.uid();
  if v_owner is null then
    raise exception 'Authentication required';
  end if;

  insert into public.safari_users (
    owner_id, id_hash, id_last4, name, dob, progress, created_at, last_login_at
  )
  values (
    v_owner, p_id_hash, p_id_last4, trim(p_name), p_dob, coalesce(p_progress, '{}'::jsonb), now(), now()
  )
  returning * into v_inserted;

  return jsonb_build_object(
    'id_hash', v_inserted.id_hash,
    'id_last4', v_inserted.id_last4,
    'name', v_inserted.name,
    'dob', v_inserted.dob,
    'progress', coalesce(v_inserted.progress, '{}'::jsonb),
    'created_at', v_inserted.created_at,
    'last_login_at', v_inserted.last_login_at
  );
end;
$$;

create or replace function public.safari_touch_login(p_id_hash text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.safari_users%rowtype;
begin
  if p_id_hash is null or p_id_hash !~ '^[0-9a-f]{64}$' then
    return null;
  end if;

  update public.safari_users
  set last_login_at = now()
  where id_hash = p_id_hash;

  select * into v_row
  from public.safari_users
  where id_hash = p_id_hash
  order by last_login_at desc
  limit 1;

  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'id_hash', v_row.id_hash,
    'id_last4', v_row.id_last4,
    'name', v_row.name,
    'dob', v_row.dob,
    'progress', coalesce(v_row.progress, '{}'::jsonb),
    'created_at', v_row.created_at,
    'last_login_at', v_row.last_login_at
  );
end;
$$;

create or replace function public.safari_update_progress(p_id_hash text, p_progress jsonb)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.safari_users%rowtype;
begin
  if p_id_hash is null or p_id_hash !~ '^[0-9a-f]{64}$' then
    return null;
  end if;

  update public.safari_users
  set progress = coalesce(p_progress, '{}'::jsonb),
      last_login_at = now()
  where id_hash = p_id_hash;

  select * into v_row
  from public.safari_users
  where id_hash = p_id_hash
  order by last_login_at desc
  limit 1;

  if not found then
    return null;
  end if;

  return jsonb_build_object(
    'id_hash', v_row.id_hash,
    'id_last4', v_row.id_last4,
    'name', v_row.name,
    'dob', v_row.dob,
    'progress', coalesce(v_row.progress, '{}'::jsonb),
    'created_at', v_row.created_at,
    'last_login_at', v_row.last_login_at
  );
end;
$$;

create or replace function public.safari_add_session_log(
  p_id_hash text,
  p_played_at timestamptz,
  p_section_name text,
  p_speed_level int,
  p_mode text,
  p_total_tries int,
  p_correct_count int,
  p_fail_count int,
  p_score int,
  p_stars_earned int,
  p_result text,
  p_duration_seconds int
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_owner uuid;
  v_log public.safari_session_logs%rowtype;
begin
  if p_id_hash is null or p_id_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Invalid id_hash';
  end if;

  select owner_id into v_owner
  from public.safari_users
  where id_hash = p_id_hash
  order by last_login_at desc, created_at asc
  limit 1;

  if v_owner is null then
    v_owner := auth.uid();
  end if;
  if v_owner is null then
    raise exception 'User not found';
  end if;

  insert into public.safari_session_logs (
    owner_id, id_hash, played_at, section_name, speed_level, mode,
    total_tries, correct_count, fail_count, score, stars_earned, result, duration_seconds
  )
  values (
    v_owner, p_id_hash, coalesce(p_played_at, now()), p_section_name, p_speed_level, p_mode,
    greatest(0, p_total_tries), greatest(0, p_correct_count), greatest(0, p_fail_count),
    greatest(0, p_score), least(3, greatest(0, p_stars_earned)),
    case when p_result = 'WIN' then 'WIN' else 'GAME_OVER' end,
    greatest(0, p_duration_seconds)
  )
  returning * into v_log;

  return to_jsonb(v_log);
end;
$$;

create or replace function public.safari_get_session_logs(p_id_hash text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_id_hash is null or p_id_hash !~ '^[0-9a-f]{64}$' then
    return '[]'::jsonb;
  end if;

  return coalesce(
    (
      select jsonb_agg(to_jsonb(l) order by l.played_at desc)
      from public.safari_session_logs l
      where l.id_hash = p_id_hash
    ),
    '[]'::jsonb
  );
end;
$$;

revoke all on function public.safari_get_user_by_hash(text) from public;
revoke all on function public.safari_upsert_user(text, text, text, date, jsonb) from public;
revoke all on function public.safari_touch_login(text) from public;
revoke all on function public.safari_update_progress(text, jsonb) from public;
revoke all on function public.safari_add_session_log(text, timestamptz, text, int, text, int, int, int, int, int, text, int) from public;
revoke all on function public.safari_get_session_logs(text) from public;

grant execute on function public.safari_get_user_by_hash(text) to authenticated;
grant execute on function public.safari_upsert_user(text, text, text, date, jsonb) to authenticated;
grant execute on function public.safari_touch_login(text) to authenticated;
grant execute on function public.safari_update_progress(text, jsonb) to authenticated;
grant execute on function public.safari_add_session_log(text, timestamptz, text, int, text, int, int, int, int, int, text, int) to authenticated;
grant execute on function public.safari_get_session_logs(text) to authenticated;

notify pgrst, 'reload schema';
