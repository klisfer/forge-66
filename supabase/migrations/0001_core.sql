-- Forge 66 core schema: profiles, onboarding, programs, quests, checkins, XP ledger,
-- freezes, achievements, push subscriptions, reminder log. RLS on every table.

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  timezone text not null default 'Asia/Kolkata',
  class text,
  hard_mode boolean not null default false,
  evening_nudge boolean not null default true,
  evening_time time not null default '21:00',
  recovery_handled_for date,
  created_at timestamptz not null default now()
);

create table public.onboarding_results (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  answers jsonb not null,
  attributes jsonb not null,
  strengths text[] not null default '{}',
  blind_spots text[] not null default '{}',
  created_at timestamptz not null default now()
);

create table public.programs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  start_date date not null,
  length_days int not null default 66,
  status text not null default 'active' check (status in ('active','completed','abandoned')),
  extended_until date,
  theme text,
  created_at timestamptz not null default now()
);
create unique index programs_one_active on public.programs(user_id) where status = 'active';

create table public.quests (
  id uuid primary key default gen_random_uuid(),
  program_id uuid not null references public.programs(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  attribute text not null check (attribute in ('vitality','clarity','momentum','calm','connection')),
  target_value numeric not null default 1 check (target_value > 0),
  unit text not null default 'times',
  days_of_week int[] not null default '{0,1,2,3,4,5,6}',
  remind_at time,
  difficulty text not null default 'medium' check (difficulty in ('easy','medium','hard')),
  template_id text,
  archived_at timestamptz,
  created_at timestamptz not null default now()
);
create index quests_user on public.quests(user_id);

create table public.checkins (
  id uuid primary key default gen_random_uuid(),
  quest_id uuid not null references public.quests(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  local_date date not null,
  value numeric,
  status text not null check (status in ('done','partial','frozen','missed')),
  created_at timestamptz not null default now(),
  unique (quest_id, local_date)
);
create index checkins_user_date on public.checkins(user_id, local_date);

create table public.xp_events (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  source text not null,
  source_id uuid,
  amount int not null,
  attribute text,
  local_date date,
  created_at timestamptz not null default now()
);
create index xp_events_user on public.xp_events(user_id);

create table public.streak_freezes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  earned_at timestamptz not null default now(),
  earned_for date,
  used_on date
);

create table public.user_achievements (
  user_id uuid not null references auth.users(id) on delete cascade,
  code text not null,
  unlocked_at timestamptz not null default now(),
  primary key (user_id, code)
);

create table public.push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  user_agent text,
  created_at timestamptz not null default now()
);

create table public.reminder_log (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  quest_id uuid references public.quests(id) on delete cascade,
  local_date date not null,
  kind text not null,
  sent_at timestamptz not null default now()
);
create unique index reminder_log_once on public.reminder_log(user_id, local_date, kind, coalesce(quest_id, '00000000-0000-0000-0000-000000000000'::uuid));

-- RLS
alter table public.profiles enable row level security;
alter table public.onboarding_results enable row level security;
alter table public.programs enable row level security;
alter table public.quests enable row level security;
alter table public.checkins enable row level security;
alter table public.xp_events enable row level security;
alter table public.streak_freezes enable row level security;
alter table public.user_achievements enable row level security;
alter table public.push_subscriptions enable row level security;
alter table public.reminder_log enable row level security;

create policy "own profile read" on public.profiles for select using (id = (select auth.uid()));
create policy "own profile update" on public.profiles for update using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy "own onboarding read" on public.onboarding_results for select using (user_id = (select auth.uid()));
create policy "own programs read" on public.programs for select using (user_id = (select auth.uid()));
create policy "own quests read" on public.quests for select using (user_id = (select auth.uid()));
create policy "own checkins read" on public.checkins for select using (user_id = (select auth.uid()));
create policy "own xp read" on public.xp_events for select using (user_id = (select auth.uid()));
create policy "own freezes read" on public.streak_freezes for select using (user_id = (select auth.uid()));
create policy "own achievements read" on public.user_achievements for select using (user_id = (select auth.uid()));
create policy "own push read" on public.push_subscriptions for select using (user_id = (select auth.uid()));
create policy "own push insert" on public.push_subscriptions for insert with check (user_id = (select auth.uid()));
create policy "own push delete" on public.push_subscriptions for delete using (user_id = (select auth.uid()));
-- quests, checkins, xp, freezes, programs are written only through the RPCs below.

-- New user -> profile
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', split_part(new.email, '@', 1)));
  return new;
end $$;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();
