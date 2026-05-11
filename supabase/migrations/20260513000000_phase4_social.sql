-- StudyVerse Phase 4: display names, leaderboard RPC, achievements, study rooms (multiplayer presence)
-- Run in Supabase SQL Editor after Phase 2 + Phase 3.

-- ─── profiles: display name + coins (coins may already exist from Phase 3) ─
alter table public.profiles
  add column if not exists display_name text;

alter table public.profiles
  add column if not exists coins integer not null default 0 check (coins >= 0);

-- ─── leaderboard (safe read via RPC only) ──────────────────────────────────
create or replace function public.get_leaderboard(p_limit integer default 30)
returns table (
  rank bigint,
  player_id uuid,
  xp integer,
  display_name text,
  streak integer,
  is_me boolean
)
language sql
security definer
set search_path = public
as $$
  select
    row_number() over (order by pr.xp_total desc)::bigint as rank,
    pr.id as player_id,
    pr.xp_total::int as xp,
    coalesce(nullif(trim(pr.display_name), ''), 'Scholar') as display_name,
    pr.current_streak::int as streak,
    (pr.id = auth.uid()) as is_me
  from public.profiles pr
  order by pr.xp_total desc
  limit least(coalesce(p_limit, 30), 100);
$$;

revoke all on function public.get_leaderboard(integer) from public;
grant execute on function public.get_leaderboard(integer) to authenticated;

-- ─── achievements catalog ─────────────────────────────────────────────────
create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  description text,
  icon text not null default '🏅',
  sort_order integer not null default 0
);

alter table public.achievements enable row level security;

drop policy if exists "achievements_read" on public.achievements;
create policy "achievements_read"
  on public.achievements for select
  to authenticated
  using (true);

insert into public.achievements (slug, title, description, icon, sort_order)
values
  ('first_focus', 'First Focus', 'Complete your first study session.', '⚡', 1),
  ('century_club', 'Century Club', 'Reach 100 total XP.', '💯', 2),
  ('thousand_league', 'Thousand League', 'Reach 1,000 total XP.', '🌟', 3),
  ('streak_spark', 'Streak Spark', 'Maintain a 3-day study streak.', '🔥', 4),
  ('streak_inferno', 'Streak Inferno', 'Maintain a 7-day study streak.', '🌋', 5),
  ('vault_builder', 'Vault Builder', 'Collect 100 coins from bosses.', '🪙', 6),
  ('study_grinder', 'Study Grinder', 'Log 10 study sessions.', '📚', 7)
on conflict (slug) do nothing;

-- ─── user achievements ─────────────────────────────────────────────────────
create table if not exists public.user_achievements (
  user_id uuid not null references auth.users (id) on delete cascade,
  achievement_id uuid not null references public.achievements (id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, achievement_id)
);

create index if not exists user_achievements_user_idx on public.user_achievements (user_id, unlocked_at desc);

alter table public.user_achievements enable row level security;

drop policy if exists "user_achievements_select_own" on public.user_achievements;
create policy "user_achievements_select_own"
  on public.user_achievements for select
  using (auth.uid() = user_id);

-- ─── sync achievements (called from app after sessions / page load) ────────
create or replace function public.sync_user_achievements()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  p public.profiles%rowtype;
  sess_cnt integer;
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  select * into p from public.profiles where id = uid;
  if not found then
    return jsonb_build_object('ok', true, 'profile', false);
  end if;

  select count(*)::int into sess_cnt from public.study_sessions where user_id = uid;

  insert into public.user_achievements (user_id, achievement_id)
  select uid, a.id from public.achievements a where a.slug = 'first_focus' and sess_cnt >= 1
  on conflict (user_id, achievement_id) do nothing;

  insert into public.user_achievements (user_id, achievement_id)
  select uid, a.id from public.achievements a where a.slug = 'century_club' and p.xp_total >= 100
  on conflict (user_id, achievement_id) do nothing;

  insert into public.user_achievements (user_id, achievement_id)
  select uid, a.id from public.achievements a where a.slug = 'thousand_league' and p.xp_total >= 1000
  on conflict (user_id, achievement_id) do nothing;

  insert into public.user_achievements (user_id, achievement_id)
  select uid, a.id from public.achievements a where a.slug = 'streak_spark' and p.current_streak >= 3
  on conflict (user_id, achievement_id) do nothing;

  insert into public.user_achievements (user_id, achievement_id)
  select uid, a.id from public.achievements a where a.slug = 'streak_inferno' and p.current_streak >= 7
  on conflict (user_id, achievement_id) do nothing;

  insert into public.user_achievements (user_id, achievement_id)
  select uid, a.id from public.achievements a where a.slug = 'vault_builder' and p.coins >= 100
  on conflict (user_id, achievement_id) do nothing;

  insert into public.user_achievements (user_id, achievement_id)
  select uid, a.id from public.achievements a where a.slug = 'study_grinder' and sess_cnt >= 10
  on conflict (user_id, achievement_id) do nothing;

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.sync_user_achievements() from public;
grant execute on function public.sync_user_achievements() to authenticated;

-- ─── study rooms (multiplayer co-working presence) ─────────────────────────
create table if not exists public.study_rooms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  host_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create index if not exists study_rooms_created_idx on public.study_rooms (created_at desc);

create table if not exists public.study_room_members (
  room_id uuid not null references public.study_rooms (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (room_id, user_id)
);

create index if not exists study_room_members_room_idx on public.study_room_members (room_id);

alter table public.study_rooms enable row level security;
alter table public.study_room_members enable row level security;

drop policy if exists "study_rooms_select" on public.study_rooms;
create policy "study_rooms_select"
  on public.study_rooms for select
  to authenticated
  using (true);

drop policy if exists "study_rooms_insert_host" on public.study_rooms;
create policy "study_rooms_insert_host"
  on public.study_rooms for insert
  to authenticated
  with check (auth.uid() = host_id);

drop policy if exists "study_room_members_select" on public.study_room_members;
-- Public read: any signed-in user can see who is in a room (MVP co-working discovery).
create policy "study_room_members_select"
  on public.study_room_members for select
  to authenticated
  using (true);

drop policy if exists "study_room_members_insert_self" on public.study_room_members;
create policy "study_room_members_insert_self"
  on public.study_room_members for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "study_room_members_delete_self" on public.study_room_members;
create policy "study_room_members_delete_self"
  on public.study_room_members for delete
  to authenticated
  using (auth.uid() = user_id);

-- Enable Realtime for room presence (if this errors, use Dashboard → Database → Replication)
do $$
begin
  alter publication supabase_realtime add table public.study_room_members;
exception
  when duplicate_object then null;
  when insufficient_privilege then null;
end $$;
