-- ============================================================================
-- KEYSTRIKE — Supabase Schema: Global Leaderboard + Google Auth + Cloud Save
-- ============================================================================
-- Jalankan seluruh script ini SEKALI di Supabase Dashboard -> SQL Editor -> Run.
-- ============================================================================

-- 1. Tabel profil & cloud save pemain (1 baris per user Google)
create table if not exists public.player_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  player_name text not null default 'Street Fighter'
    check (char_length(trim(player_name)) between 1 and 24),
  avatar_url text,
  outfit_name text not null default 'Kaos Polos'
    check (char_length(outfit_name) <= 48),
  best_wpm integer not null default 0
    check (best_wpm >= 0 and best_wpm <= 260),
  best_combo integer not null default 0
    check (best_combo >= 0 and best_combo <= 500),
  stages_cleared integer not null default 0
    check (stages_cleared >= 0 and stages_cleared <= 20),
  best_endless_wave integer not null default 0
    check (best_endless_wave >= 0 and best_endless_wave <= 999),
  pvp_wins integer not null default 0
    check (pvp_wins >= 0 and pvp_wins <= 100000),
  total_wins integer not null default 0
    check (total_wins >= 0 and total_wins <= 100000),
  power_score integer not null default 0
    check (power_score >= 0),
  is_supporter boolean not null default false,
  profile_json jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- 2. Hitung power_score otomatis di server (anti-spoof dari client)
create or replace function public.compute_keystrike_power_score()
returns trigger
language plpgsql
as $$
begin
  new.player_name := left(coalesce(nullif(trim(new.player_name), ''), 'Street Fighter'), 18);
  new.outfit_name := left(coalesce(nullif(trim(new.outfit_name), ''), 'Kaos Polos'), 42);
  new.best_wpm := least(greatest(coalesce(new.best_wpm, 0), 0), 260);
  new.best_combo := least(greatest(coalesce(new.best_combo, 0), 0), 500);
  new.stages_cleared := least(greatest(coalesce(new.stages_cleared, 0), 0), 20);
  new.best_endless_wave := least(greatest(coalesce(new.best_endless_wave, 0), 0), 999);
  new.pvp_wins := greatest(coalesce(new.pvp_wins, 0), 0);
  new.total_wins := greatest(coalesce(new.total_wins, 0), 0);

  new.power_score :=
    new.best_wpm * 14 +
    new.best_combo * 28 +
    new.stages_cleared * 185 +
    new.best_endless_wave * 145 +
    new.pvp_wins * 280 +
    new.total_wins * 60;

  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_keystrike_power_score on public.player_profiles;
create trigger trg_keystrike_power_score
before insert or update on public.player_profiles
for each row execute function public.compute_keystrike_power_score();

-- 3. Index cepat untuk semua mode sort World Leaderboard
create index if not exists idx_keystrike_lb_power on public.player_profiles (power_score desc, best_wpm desc);
create index if not exists idx_keystrike_lb_wpm on public.player_profiles (best_wpm desc, power_score desc);
create index if not exists idx_keystrike_lb_pvp on public.player_profiles (pvp_wins desc, best_wpm desc);
create index if not exists idx_keystrike_lb_endless on public.player_profiles (best_endless_wave desc, best_wpm desc);

-- 4. Row-Level Security (profile_json & redeemedCodes 100% privat milik user sendiri!)
alter table public.player_profiles enable row level security;

drop policy if exists "Users read own profile" on public.player_profiles;
create policy "Users read own profile"
  on public.player_profiles
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users insert own profile" on public.player_profiles;
create policy "Users insert own profile"
  on public.player_profiles
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users update own profile" on public.player_profiles;
create policy "Users update own profile"
  on public.player_profiles
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- 5. Public RPC untuk Global Leaderboard (hanya mengembalikan kolom ranking publik — aman!)
drop function if exists public.get_global_leaderboard(text, integer);
create or replace function public.get_global_leaderboard(
  sort_by text default 'power',
  max_rows integer default 100
)
returns table (
  user_id uuid,
  player_name text,
  avatar_url text,
  outfit_name text,
  best_wpm integer,
  best_combo integer,
  stages_cleared integer,
  best_endless_wave integer,
  pvp_wins integer,
  total_wins integer,
  power_score integer,
  is_supporter boolean,
  has_mythic boolean,
  has_hero boolean,
  updated_at timestamptz
)
language sql
security definer
set search_path = public
as $$
  select
    p.user_id,
    p.player_name,
    p.avatar_url,
    p.outfit_name,
    p.best_wpm,
    p.best_combo,
    p.stages_cleared,
    p.best_endless_wave,
    p.pvp_wins,
    p.total_wins,
    p.power_score,
    p.is_supporter,
    (
      coalesce(p.profile_json->'ownedPacks', '[]'::jsonb) ? 'mythic_vip'
      or (
        coalesce(p.profile_json->'unlockedCostumes', '[]'::jsonb) ?& array['barongsai-legend', 'gatotkaca-mech', 'oni-cyber-shogun']
      )
      or (
        p.is_supporter
        and not (coalesce(p.profile_json->'ownedPacks', '[]'::jsonb) ? 'superhero_pack')
      )
    ) as has_mythic,
    (
      coalesce(p.profile_json->'ownedPacks', '[]'::jsonb) ? 'superhero_pack'
      or (
        coalesce(p.profile_json->'unlockedCostumes', '[]'::jsonb) ?& array['iron-striker', 'street-arachnid', 'captain-sentinel']
      )
    ) as has_hero,
    p.updated_at
  from public.player_profiles p
  order by
    case when sort_by = 'wpm' then p.best_wpm end desc nulls last,
    case when sort_by = 'pvp' then p.pvp_wins end desc nulls last,
    case when sort_by = 'endless' then p.best_endless_wave end desc nulls last,
    p.power_score desc,
    p.best_wpm desc,
    p.updated_at desc
  limit least(greatest(coalesce(max_rows, 100), 1), 100);
$$;

grant execute on function public.get_global_leaderboard(text, integer) to anon, authenticated;
