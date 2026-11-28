-- AIRWISE Initial PostgreSQL Schema & Row Level Security
-- Compatible with Supabase Auth (auth.users)

create extension if not exists "pgcrypto";

-- 1. User Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text,
  preferences jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Households
create table if not exists public.households (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null,
  budget_monthly numeric(10, 2) not null default 2000,
  home_config jsonb not null default '{}'::jsonb,
  preferred_language text not null default 'en',
  city_id text not null default 'kolkata',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_households_owner_id on public.households (owner_id);

-- 3. Household Members
create table if not exists public.household_members (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  display_name text not null,
  age_group text not null,
  considerations jsonb not null default '[]'::jsonb,
  schedule_summary text not null default '',
  commute_mode text not null default 'bus',
  commute_minutes_per_day integer not null default 0,
  outdoor_exercise_minutes integer not null default 0,
  created_at timestamptz not null default now()
);
create index if not exists idx_household_members_household_id on public.household_members (household_id);

-- 4. Saved Locations
create table if not exists public.saved_locations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  city text not null,
  region text not null default '',
  country text not null default 'India',
  latitude double precision not null,
  longitude double precision not null,
  timezone text not null default 'Asia/Kolkata',
  created_at timestamptz not null default now(),
  constraint uq_saved_locations_user_city unique (user_id, city, latitude, longitude)
);
create index if not exists idx_saved_locations_user_id on public.saved_locations (user_id);

-- 5. Environmental Observations (Server/service_role writes only; read-only for users)
create table if not exists public.air_observations (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  provider_record_id text,
  location_id text not null,
  pollutant text not null,
  value double precision,
  unit text not null,
  observed_at timestamptz not null,
  source_metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  constraint uq_air_obs_dedup unique (provider, location_id, pollutant, observed_at)
);
create index if not exists idx_air_observations_loc_time on public.air_observations (location_id, observed_at desc);

-- 6. Environmental Forecasts (Server/service_role writes only; read-only for users)
create table if not exists public.air_forecasts (
  id uuid primary key default gen_random_uuid(),
  provider text not null,
  location_id text not null,
  pollutant text not null,
  value double precision,
  unit text not null,
  valid_at timestamptz not null,
  generated_at timestamptz not null default now(),
  source_metadata jsonb not null default '{}'::jsonb,
  constraint uq_air_forecast_dedup unique (provider, location_id, pollutant, valid_at, generated_at)
);
create index if not exists idx_air_forecasts_loc_valid on public.air_forecasts (location_id, valid_at asc);

-- 7. Daily Protection Plans
create table if not exists public.daily_plans (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  plan_date date not null,
  plan_json jsonb not null,
  environmental_snapshot jsonb not null,
  model_version text not null,
  created_at timestamptz not null default now()
);
create index if not exists idx_daily_plans_household_date on public.daily_plans (household_id, plan_date desc);

-- 8. Recommendations
create table if not exists public.recommendations (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.daily_plans (id) on delete cascade,
  category text not null,
  title text not null,
  description text not null,
  priority text not null,
  assumptions jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_recommendations_plan_id on public.recommendations (plan_id);

-- 9. Action / Habit Logs
create table if not exists public.action_logs (
  id uuid primary key default gen_random_uuid(),
  recommendation_id uuid references public.recommendations (id) on delete set null,
  user_id uuid not null references auth.users (id) on delete cascade,
  action_title text not null default '',
  category text not null default 'indoor',
  status text not null check (status in ('completed', 'skipped')),
  completed_at timestamptz not null default now()
);
create index if not exists idx_action_logs_user_id on public.action_logs (user_id, completed_at desc);

-- 10. Rooms
create table if not exists public.rooms (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  name text not null,
  floor_area_m2 double precision not null check (floor_area_m2 > 0),
  ceiling_height_m double precision not null check (ceiling_height_m > 0),
  volume_m3 double precision not null check (volume_m3 > 0),
  created_at timestamptz not null default now()
);
create index if not exists idx_rooms_household_id on public.rooms (household_id);

-- 11. Purifier Profiles
create table if not exists public.purifier_profiles (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms (id) on delete cascade,
  cadr_m3h double precision not null check (cadr_m3h >= 0),
  filter_type text not null,
  operating_hours double precision not null check (operating_hours >= 0 and operating_hours <= 24),
  created_at timestamptz not null default now()
);
create index if not exists idx_purifier_profiles_room_id on public.purifier_profiles (room_id);

-- 12. Impact Estimates
create table if not exists public.impact_estimates (
  id uuid primary key default gen_random_uuid(),
  household_id uuid not null references public.households (id) on delete cascade,
  metric text not null,
  estimated_value double precision not null,
  unit text not null,
  assumptions jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_impact_estimates_household_id on public.impact_estimates (household_id, created_at desc);

-- 13. Chat Sessions
create table if not exists public.chat_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  created_at timestamptz not null default now()
);
create index if not exists idx_chat_sessions_user_id on public.chat_sessions (user_id, created_at desc);

-- 14. Chat Messages
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.chat_sessions (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  sources jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists idx_chat_messages_session_id on public.chat_messages (session_id, created_at asc);

-- 15. User Feedback
create table if not exists public.user_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  feature text not null,
  rating integer not null check (rating between 1 and 5),
  comment text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists idx_user_feedback_user_id on public.user_feedback (user_id);

-- =====================================================================
-- ROW LEVEL SECURITY (RLS)
-- =====================================================================

alter table public.profiles enable row level security;
alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.saved_locations enable row level security;
alter table public.air_observations enable row level security;
alter table public.air_forecasts enable row level security;
alter table public.daily_plans enable row level security;
alter table public.recommendations enable row level security;
alter table public.action_logs enable row level security;
alter table public.rooms enable row level security;
alter table public.purifier_profiles enable row level security;
alter table public.impact_estimates enable row level security;
alter table public.chat_sessions enable row level security;
alter table public.chat_messages enable row level security;
alter table public.user_feedback enable row level security;

-- Profiles: own profile only
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id);

-- Households: owner only
create policy "households_all_own" on public.households
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- Household Members: via household ownership
create policy "household_members_all_own" on public.household_members
  for all using (
    exists (
      select 1 from public.households h
      where h.id = household_id and h.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.households h
      where h.id = household_id and h.owner_id = auth.uid()
    )
  );

-- Saved Locations: own user only
create policy "saved_locations_all_own" on public.saved_locations
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Air Observations & Forecasts: read-only for users, NO insert/update/delete policies for ordinary users
create policy "air_observations_read_all" on public.air_observations
  for select using (true);
create policy "air_forecasts_read_all" on public.air_forecasts
  for select using (true);

-- Daily Plans: via household ownership
create policy "daily_plans_all_own" on public.daily_plans
  for all using (
    exists (
      select 1 from public.households h
      where h.id = household_id and h.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.households h
      where h.id = household_id and h.owner_id = auth.uid()
    )
  );

-- Recommendations: via daily_plans -> households ownership
create policy "recommendations_all_own" on public.recommendations
  for all using (
    exists (
      select 1 from public.daily_plans dp
      join public.households h on h.id = dp.household_id
      where dp.id = plan_id and h.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.daily_plans dp
      join public.households h on h.id = dp.household_id
      where dp.id = plan_id and h.owner_id = auth.uid()
    )
  );

-- Action Logs: own user only
create policy "action_logs_all_own" on public.action_logs
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Rooms: via household ownership
create policy "rooms_all_own" on public.rooms
  for all using (
    exists (
      select 1 from public.households h
      where h.id = household_id and h.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.households h
      where h.id = household_id and h.owner_id = auth.uid()
    )
  );

-- Purifier Profiles: via rooms -> households ownership
create policy "purifier_profiles_all_own" on public.purifier_profiles
  for all using (
    exists (
      select 1 from public.rooms r
      join public.households h on h.id = r.household_id
      where r.id = room_id and h.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.rooms r
      join public.households h on h.id = r.household_id
      where r.id = room_id and h.owner_id = auth.uid()
    )
  );

-- Impact Estimates: via household ownership
create policy "impact_estimates_all_own" on public.impact_estimates
  for all using (
    exists (
      select 1 from public.households h
      where h.id = household_id and h.owner_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.households h
      where h.id = household_id and h.owner_id = auth.uid()
    )
  );

-- Chat Sessions: own user only
create policy "chat_sessions_all_own" on public.chat_sessions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Chat Messages: via chat_sessions ownership
create policy "chat_messages_all_own" on public.chat_messages
  for all using (
    exists (
      select 1 from public.chat_sessions cs
      where cs.id = session_id and cs.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.chat_sessions cs
      where cs.id = session_id and cs.user_id = auth.uid()
    )
  );

-- User Feedback: own user only
create policy "user_feedback_all_own" on public.user_feedback
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
