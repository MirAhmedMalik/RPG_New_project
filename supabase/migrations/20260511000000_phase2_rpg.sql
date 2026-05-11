-- StudyVerse Phase 2: profiles (XP / streaks), tasks, study_sessions, RPC
-- Run in Supabase SQL Editor (or supabase db push) after reviewing.

-- ─── profiles ─────────────────────────────────────────────────────────────
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  xp_total integer not null default 0 check (xp_total >= 0),
  current_streak integer not null default 0 check (current_streak >= 0),
  longest_streak integer not null default 0 check (longest_streak >= 0),
  last_study_date date,
  updated_at timestamptz not null default now()
);

create index if not exists profiles_updated_at_idx on public.profiles (updated_at desc);

alter table public.profiles enable row level security;

create policy "profiles_select_own"
  on public.profiles for select
  using (auth.uid() = id);

create policy "profiles_insert_own"
  on public.profiles for insert
  with check (auth.uid() = id);

create policy "profiles_update_own"
  on public.profiles for update
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Auto-create profile on signup (rename if it collides with an existing trigger)
create or replace function public.studyverse_handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id)
  values (new.id)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists studyverse_on_auth_user_created on auth.users;
create trigger studyverse_on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.studyverse_handle_new_user();

-- ─── tasks ─────────────────────────────────────────────────────────────────
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  done boolean not null default false,
  sort_order integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists tasks_user_sort_idx on public.tasks (user_id, sort_order, created_at);

alter table public.tasks enable row level security;

create policy "tasks_all_own"
  on public.tasks for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ─── study_sessions ────────────────────────────────────────────────────────
create table if not exists public.study_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  duration_seconds integer not null check (duration_seconds >= 60),
  xp_earned integer not null check (xp_earned >= 0),
  created_at timestamptz not null default now()
);

create index if not exists study_sessions_user_created_idx
  on public.study_sessions (user_id, created_at desc);

alter table public.study_sessions enable row level security;

create policy "study_sessions_select_own"
  on public.study_sessions for select
  using (auth.uid() = user_id);

create policy "study_sessions_insert_own"
  on public.study_sessions for insert
  with check (auth.uid() = user_id);

-- ─── RPC: complete session (XP + streak + log) in one transaction ───────────
create or replace function public.complete_study_session(p_duration_seconds integer)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  uid uuid := auth.uid();
  v_xp integer;
  today date := (timezone('utc', now()))::date;
  prof public.profiles%rowtype;
  new_streak integer;
  new_longest integer;
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  if p_duration_seconds is null or p_duration_seconds < 60 then
    raise exception 'Session must be at least 60 seconds';
  end if;

  v_xp := greatest(1, floor((p_duration_seconds::numeric * 2) / 60)::int);

  insert into public.profiles (id)
  values (uid)
  on conflict (id) do nothing;

  select * into prof from public.profiles where id = uid for update;

  insert into public.study_sessions (user_id, duration_seconds, xp_earned)
  values (uid, p_duration_seconds, v_xp);

  if prof.last_study_date is null then
    new_streak := 1;
    new_longest := greatest(prof.longest_streak, 1);
    update public.profiles
    set
      xp_total = prof.xp_total + v_xp,
      current_streak = new_streak,
      longest_streak = new_longest,
      last_study_date = today,
      updated_at = now()
    where id = uid;
  elsif prof.last_study_date = today then
    new_streak := prof.current_streak;
    new_longest := prof.longest_streak;
    update public.profiles
    set
      xp_total = prof.xp_total + v_xp,
      updated_at = now()
    where id = uid;
  elsif prof.last_study_date = today - 1 then
    new_streak := prof.current_streak + 1;
    new_longest := greatest(prof.longest_streak, new_streak);
    update public.profiles
    set
      xp_total = prof.xp_total + v_xp,
      current_streak = new_streak,
      longest_streak = new_longest,
      last_study_date = today,
      updated_at = now()
    where id = uid;
  else
    new_streak := 1;
    new_longest := greatest(prof.longest_streak, 1);
    update public.profiles
    set
      xp_total = prof.xp_total + v_xp,
      current_streak = new_streak,
      longest_streak = new_longest,
      last_study_date = today,
      updated_at = now()
    where id = uid;
  end if;

  select * into prof from public.profiles where id = uid;

  return jsonb_build_object(
    'xp_earned', v_xp,
    'xp_total', prof.xp_total,
    'current_streak', prof.current_streak,
    'longest_streak', prof.longest_streak,
    'last_study_date', prof.last_study_date
  );
end;
$$;

revoke all on function public.complete_study_session(integer) from public;
grant execute on function public.complete_study_session(integer) to authenticated;
