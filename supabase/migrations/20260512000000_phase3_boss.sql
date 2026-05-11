-- StudyVerse Phase 3: exam bosses, HP, coins rewards, tied to study sessions
-- Run after Phase 2. Replaces public.complete_study_session to apply boss damage.

-- ─── profiles: coins (rewards) ─────────────────────────────────────────────
alter table public.profiles
  add column if not exists coins integer not null default 0 check (coins >= 0);

-- ─── bosses (catalog) ──────────────────────────────────────────────────────
create table if not exists public.bosses (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  description text,
  max_hp integer not null check (max_hp > 0),
  reward_coins integer not null default 0 check (reward_coins >= 0),
  sort_order integer not null default 0
);

create index if not exists bosses_sort_idx on public.bosses (sort_order asc);

alter table public.bosses enable row level security;

drop policy if exists "bosses_select_authenticated" on public.bosses;
create policy "bosses_select_authenticated"
  on public.bosses for select
  to authenticated
  using (true);

-- Seed exam bosses (fixed IDs for idempotent re-runs)
insert into public.bosses (id, slug, name, description, max_hp, reward_coins, sort_order)
values
  (
    'a2000001-0000-4000-8000-000000000001',
    'final-exams',
    'Final Exams',
    'The ultimate gatekeeper of your GPA. Every study session chips away at its resolve.',
    1000,
    250,
    1
  ),
  (
    'a2000002-0000-4000-8000-000000000002',
    'midterm-dragon',
    'Midterm Dragon',
    'Breathes curveballs and time pressure. Keep your streak to break its armor.',
    650,
    120,
    2
  ),
  (
    'a2000003-0000-4000-8000-000000000003',
    'pop-quiz-phantom',
    'Pop Quiz Phantom',
    'Appears when you skip review day. Short sessions still count as strikes.',
    420,
    90,
    3
  )
on conflict (slug) do nothing;

-- ─── user boss state (one active boss per player) ───────────────────────────
create table if not exists public.user_boss_state (
  user_id uuid primary key references auth.users (id) on delete cascade,
  boss_id uuid not null references public.bosses (id),
  hp_remaining integer not null check (hp_remaining >= 0),
  updated_at timestamptz not null default now()
);

create index if not exists user_boss_state_boss_idx on public.user_boss_state (boss_id);

alter table public.user_boss_state enable row level security;

drop policy if exists "user_boss_state_select_own" on public.user_boss_state;
create policy "user_boss_state_select_own"
  on public.user_boss_state for select
  using (auth.uid() = user_id);

drop policy if exists "user_boss_state_insert_own" on public.user_boss_state;
create policy "user_boss_state_insert_own"
  on public.user_boss_state for insert
  with check (auth.uid() = user_id);

drop policy if exists "user_boss_state_update_own" on public.user_boss_state;
create policy "user_boss_state_update_own"
  on public.user_boss_state for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- ─── RPC: session complete + boss damage + rewards ─────────────────────────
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
  v_has_bosses boolean := false;
  v_st public.user_boss_state%rowtype;
  v_boss_row public.bosses%rowtype;
  v_next_boss public.bosses%rowtype;
  v_hp_before integer;
  v_hp_after integer;
  v_boss_defeated boolean := false;
  v_reward integer := 0;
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

  select exists (select 1 from public.bosses) into v_has_bosses;

  if v_has_bosses then
    select * into v_st from public.user_boss_state where user_id = uid for update;
    if not found then
      select * into v_boss_row from public.bosses order by sort_order asc limit 1;
      insert into public.user_boss_state (user_id, boss_id, hp_remaining)
      values (uid, v_boss_row.id, v_boss_row.max_hp);
      select * into v_st from public.user_boss_state where user_id = uid for update;
      select * into v_boss_row from public.bosses where id = v_st.boss_id;
    else
      select * into v_boss_row from public.bosses where id = v_st.boss_id;
    end if;

    v_hp_before := v_st.hp_remaining;
    v_hp_after := greatest(0, v_hp_before - v_xp);

    if v_hp_after > 0 then
      update public.user_boss_state
      set hp_remaining = v_hp_after, updated_at = now()
      where user_id = uid;
    else
      v_boss_defeated := true;
      v_reward := v_boss_row.reward_coins;
      update public.profiles
      set coins = coins + v_reward, updated_at = now()
      where id = uid;

      select * into v_next_boss
      from public.bosses
      where sort_order > v_boss_row.sort_order
      order by sort_order asc
      limit 1;

      if not found then
        select * into v_next_boss from public.bosses order by sort_order asc limit 1;
      end if;

      update public.user_boss_state
      set
        boss_id = v_next_boss.id,
        hp_remaining = v_next_boss.max_hp,
        updated_at = now()
      where user_id = uid;

      v_hp_after := v_next_boss.max_hp;
      v_boss_row := v_next_boss;
    end if;
  end if;

  select * into prof from public.profiles where id = uid;

  return jsonb_build_object(
    'xp_earned', v_xp,
    'xp_total', prof.xp_total,
    'current_streak', prof.current_streak,
    'longest_streak', prof.longest_streak,
    'last_study_date', prof.last_study_date,
    'coins_total', prof.coins,
    'boss',
    case
      when v_has_bosses then
        jsonb_build_object(
          'damage', v_xp,
          'hp_before', v_hp_before,
          'hp_after', v_hp_after,
          'max_hp', v_boss_row.max_hp,
          'name', v_boss_row.name,
          'slug', v_boss_row.slug,
          'description', v_boss_row.description,
          'defeated', v_boss_defeated,
          'reward_coins', v_reward
        )
      else
        null::jsonb
    end
  );
end;
$$;

revoke all on function public.complete_study_session(integer) from public;
grant execute on function public.complete_study_session(integer) to authenticated;
