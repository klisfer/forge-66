-- Game logic lives in SECURITY DEFINER functions so clients can't award themselves XP.

create or replace function public.local_today(p_uid uuid) returns date
language sql stable security definer set search_path = '' as $$
  select (now() at time zone coalesce((select timezone from public.profiles where id = p_uid), 'Asia/Kolkata'))::date
$$;

create or replace function public.xp_for(p_difficulty text) returns int
language sql immutable as $$
  select case p_difficulty when 'easy' then 10 when 'hard' then 35 else 20 end
$$;

create or replace function public.level_for(p_xp int) returns int
language sql immutable as $$
  -- threshold(L) = 25 * L * (L - 1): L2 at 50 XP, L3 at 150, L4 at 300, L5 at 500
  select greatest(1, floor((1 + sqrt(1 + 4.0 * greatest(p_xp, 0) / 25)) / 2)::int)
$$;

-- Quests scheduled for a user on a date (respects program start, creation and archive dates)
create or replace function public.scheduled_quests(p_uid uuid, p_date date)
returns setof public.quests
language sql stable security definer set search_path = '' as $$
  select q.* from public.quests q
  join public.programs p on p.id = q.program_id
  where q.user_id = p_uid
    and p.status in ('active','completed')
    and p_date >= p.start_date
    and extract(dow from p_date)::int = any(q.days_of_week)
    and (q.created_at at time zone coalesce((select timezone from public.profiles where id = p_uid), 'Asia/Kolkata'))::date <= p_date
    and (q.archived_at is null or (q.archived_at at time zone coalesce((select timezone from public.profiles where id = p_uid), 'Asia/Kolkata'))::date > p_date)
$$;

-- 'complete' | 'incomplete' | 'rest'
create or replace function public.day_status(p_uid uuid, p_date date) returns text
language sql stable security definer set search_path = '' as $$
  with s as (select id from public.scheduled_quests(p_uid, p_date)),
       ok as (select c.quest_id from public.checkins c
              where c.user_id = p_uid and c.local_date = p_date and c.status in ('done','frozen')
                and c.quest_id in (select id from s))
  select case when (select count(*) from s) = 0 then 'rest'
              when (select count(*) from ok) >= (select count(*) from s) then 'complete'
              else 'incomplete' end
$$;

create or replace function public.day_streak(p_uid uuid) returns int
language plpgsql stable security definer set search_path = '' as $$
declare
  d date := public.local_today(p_uid);
  first_day date;
  n int := 0;
  st text;
  i int := 0;
begin
  select min(start_date) into first_day from public.programs where user_id = p_uid;
  if first_day is null then return 0; end if;
  -- today counts only once it is complete
  if public.day_status(p_uid, d) <> 'complete' then d := d - 1; end if;
  while d >= first_day and i < 800 loop
    st := public.day_status(p_uid, d);
    if st = 'complete' then n := n + 1;
    elsif st = 'incomplete' then exit;
    end if;
    d := d - 1; i := i + 1;
  end loop;
  return n;
end $$;

create or replace function public.get_stats() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  xp int;
  prog public.programs;
  today date;
begin
  if uid is null then raise exception 'not signed in'; end if;
  today := public.local_today(uid);
  select coalesce(sum(amount), 0) into xp from public.xp_events where user_id = uid;
  select * into prog from public.programs where user_id = uid and status = 'active' limit 1;
  return jsonb_build_object(
    'today', today,
    'total_xp', greatest(xp, 0),
    'level', public.level_for(xp),
    'day_streak', public.day_streak(uid),
    'freezes', (select count(*) from public.streak_freezes where user_id = uid and used_on is null),
    'attributes', coalesce((select jsonb_object_agg(attribute, s) from (
        select attribute, greatest(sum(amount), 0) s from public.xp_events
        where user_id = uid and attribute is not null group by attribute) a), '{}'::jsonb),
    'program', case when prog.id is null then null else jsonb_build_object(
        'id', prog.id, 'start_date', prog.start_date, 'length_days', prog.length_days,
        'day', (today - prog.start_date) + 1) end,
    'today_status', public.day_status(uid, today)
  );
end $$;

create or replace function public.complete_quest(p_quest_id uuid, p_value numeric default null) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  q public.quests;
  today date;
  existing public.checkins;
  gained int := 0;
  lvl_before int;
  streak int;
  day_done boolean := false;
  hard boolean;
begin
  if uid is null then raise exception 'not signed in'; end if;
  select * into q from public.quests where id = p_quest_id and user_id = uid and archived_at is null;
  if q.id is null then raise exception 'quest not found'; end if;
  today := public.local_today(uid);
  select public.level_for(coalesce(sum(amount),0)::int) into lvl_before from public.xp_events where user_id = uid;
  select * into existing from public.checkins where quest_id = q.id and local_date = today;
  if existing.id is not null and existing.status = 'done' then
    return public.get_stats() || jsonb_build_object('xp_gained', 0, 'day_complete', public.day_status(uid, today) = 'complete', 'leveled_up', false);
  end if;
  insert into public.checkins (quest_id, user_id, local_date, value, status)
  values (q.id, uid, today, coalesce(p_value, q.target_value), 'done')
  on conflict (quest_id, local_date) do update set status = 'done', value = excluded.value, created_at = now();

  insert into public.xp_events (user_id, source, source_id, amount, attribute, local_date)
  values (uid, 'quest', q.id, public.xp_for(q.difficulty), q.attribute, today);
  gained := public.xp_for(q.difficulty);

  if public.day_status(uid, today) = 'complete' then
    day_done := true;
    if not exists (select 1 from public.xp_events where user_id = uid and source = 'day_bonus' and local_date = today) then
      insert into public.xp_events (user_id, source, amount, local_date) values (uid, 'day_bonus', 25, today);
      gained := gained + 25;
      streak := public.day_streak(uid);
      if streak > 0 and streak % 7 = 0
         and not exists (select 1 from public.xp_events where user_id = uid and source = 'streak_bonus' and local_date = today) then
        insert into public.xp_events (user_id, source, amount, local_date) values (uid, 'streak_bonus', 50, today);
        gained := gained + 50;
        select hard_mode into hard from public.profiles where id = uid;
        if not coalesce(hard, false)
           and (select count(*) from public.streak_freezes where user_id = uid and used_on is null) < 2 then
          insert into public.streak_freezes (user_id, earned_for) values (uid, today);
        end if;
      end if;
    end if;
  end if;

  return public.get_stats() || jsonb_build_object(
    'xp_gained', gained, 'day_complete', day_done,
    'leveled_up', (public.get_stats()->>'level')::int > lvl_before);
end $$;

create or replace function public.undo_quest(p_quest_id uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  today date;
  q_xp int;
  bonus int;
begin
  if uid is null then raise exception 'not signed in'; end if;
  today := public.local_today(uid);
  delete from public.checkins where quest_id = p_quest_id and user_id = uid and local_date = today and status = 'done';
  if not found then return public.get_stats(); end if;
  select coalesce(sum(amount),0) into q_xp from public.xp_events
   where user_id = uid and source = 'quest' and source_id = p_quest_id and local_date = today;
  if q_xp > 0 then
    insert into public.xp_events (user_id, source, source_id, amount, attribute, local_date)
    select uid, 'quest', p_quest_id, -q_xp, attribute, today from public.quests where id = p_quest_id;
  end if;
  select coalesce(sum(amount),0) into bonus from public.xp_events where user_id = uid and source = 'day_bonus' and local_date = today;
  if bonus > 0 then
    insert into public.xp_events (user_id, source, amount, local_date) values (uid, 'day_bonus', -bonus, today);
  end if;
  return public.get_stats();
end $$;

-- Create the program from onboarding. Payload:
-- {timezone, class, display_name, answers, attributes, strengths, blind_spots, quests: [{title, attribute, target_value, unit, days_of_week, remind_at, difficulty, template_id}]}
create or replace function public.start_program(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  prog_id uuid;
  qq jsonb;
  tz text := coalesce(nullif(p->>'timezone', ''), 'Asia/Kolkata');
begin
  if uid is null then raise exception 'not signed in'; end if;
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = tz) then tz := 'Asia/Kolkata'; end if;
  select id into prog_id from public.programs where user_id = uid and status = 'active';
  if prog_id is not null then return prog_id; end if;
  if jsonb_array_length(coalesce(p->'quests', '[]'::jsonb)) = 0 then raise exception 'pick at least one quest'; end if;
  if jsonb_array_length(p->'quests') > 5 then raise exception 'up to 5 quests'; end if;

  update public.profiles set timezone = tz, class = p->>'class',
    display_name = coalesce(nullif(p->>'display_name', ''), display_name)
  where id = uid;

  if p ? 'answers' then
    insert into public.onboarding_results (user_id, answers, attributes, strengths, blind_spots)
    values (uid, coalesce(p->'answers', '{}'), coalesce(p->'attributes', '{}'),
      coalesce(array(select jsonb_array_elements_text(p->'strengths')), '{}'),
      coalesce(array(select jsonb_array_elements_text(p->'blind_spots')), '{}'));
  end if;

  insert into public.programs (user_id, start_date) values (uid, (now() at time zone tz)::date) returning id into prog_id;

  for qq in select * from jsonb_array_elements(p->'quests') loop
    insert into public.quests (program_id, user_id, title, attribute, target_value, unit, days_of_week, remind_at, difficulty, template_id)
    values (prog_id, uid, left(qq->>'title', 80), qq->>'attribute',
      coalesce((qq->>'target_value')::numeric, 1), coalesce(nullif(qq->>'unit', ''), 'times'),
      coalesce(array(select jsonb_array_elements_text(qq->'days_of_week'))::int[], '{0,1,2,3,4,5,6}'),
      nullif(qq->>'remind_at', '')::time, coalesce(qq->>'difficulty', 'medium'), qq->>'template_id');
  end loop;
  return prog_id;
end $$;

-- Create or edit one quest. {id?, title, attribute, target_value, unit, days_of_week, remind_at, difficulty, archived?}
create or replace function public.save_quest(p jsonb) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  prog_id uuid;
  qid uuid := nullif(p->>'id', '')::uuid;
  days int[] := coalesce(array(select jsonb_array_elements_text(p->'days_of_week'))::int[], '{0,1,2,3,4,5,6}');
begin
  if uid is null then raise exception 'not signed in'; end if;
  if cardinality(days) = 0 then raise exception 'pick at least one day'; end if;
  if qid is null then
    select id into prog_id from public.programs where user_id = uid and status = 'active';
    if prog_id is null then raise exception 'no active program'; end if;
    if (select count(*) from public.quests where program_id = prog_id and archived_at is null) >= 5 then
      raise exception 'The free plan has up to 5 quests';
    end if;
    insert into public.quests (program_id, user_id, title, attribute, target_value, unit, days_of_week, remind_at, difficulty)
    values (prog_id, uid, left(p->>'title', 80), p->>'attribute', coalesce((p->>'target_value')::numeric, 1),
      coalesce(nullif(p->>'unit', ''), 'times'), days, nullif(p->>'remind_at', '')::time, coalesce(p->>'difficulty', 'medium'))
    returning id into qid;
  else
    update public.quests set
      title = left(coalesce(p->>'title', title), 80),
      attribute = coalesce(p->>'attribute', attribute),
      target_value = coalesce((p->>'target_value')::numeric, target_value),
      unit = coalesce(nullif(p->>'unit', ''), unit),
      days_of_week = days,
      remind_at = case when p ? 'remind_at' then nullif(p->>'remind_at', '')::time else remind_at end,
      difficulty = coalesce(p->>'difficulty', difficulty),
      archived_at = case when (p->>'archived')::boolean then now() else archived_at end
    where id = qid and user_id = uid;
    if not found then raise exception 'quest not found'; end if;
  end if;
  return qid;
end $$;

-- Missed-day recovery for the user's local yesterday
create or replace function public.get_recovery() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  y date;
  handled date;
begin
  if uid is null then raise exception 'not signed in'; end if;
  y := public.local_today(uid) - 1;
  select recovery_handled_for into handled from public.profiles where id = uid;
  if handled is not null and handled >= y then return null; end if;
  if public.day_status(uid, y) <> 'incomplete' then return null; end if;
  return jsonb_build_object(
    'date', y,
    'freezes', (select count(*) from public.streak_freezes where user_id = uid and used_on is null),
    'hard_mode', (select hard_mode from public.profiles where id = uid),
    'missed', (select coalesce(jsonb_agg(jsonb_build_object('id', s.id, 'title', s.title, 'target_value', s.target_value, 'unit', s.unit)), '[]')
               from public.scheduled_quests(uid, y) s
               where s.archived_at is null and not exists (select 1 from public.checkins c where c.quest_id = s.id and c.local_date = y and c.status in ('done','frozen'))));
end $$;

-- action: 'freeze' | 'shrink' | 'reset'
create or replace function public.resolve_missed_day(p_action text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  y date;
  fr uuid;
  hard boolean;
begin
  if uid is null then raise exception 'not signed in'; end if;
  y := public.local_today(uid) - 1;
  select hard_mode into hard from public.profiles where id = uid;
  if p_action = 'freeze' then
    if hard then raise exception 'Freezes are off in hard mode'; end if;
    select id into fr from public.streak_freezes where user_id = uid and used_on is null order by earned_at limit 1;
    if fr is null then raise exception 'No streak freezes left'; end if;
    update public.streak_freezes set used_on = y where id = fr;
    insert into public.checkins (quest_id, user_id, local_date, status)
    select s.id, uid, y, 'frozen' from public.scheduled_quests(uid, y) s
    on conflict (quest_id, local_date) do update set status = 'frozen'
      where public.checkins.status not in ('done');
  elsif p_action = 'shrink' then
    update public.quests q set target_value = ceil(q.target_value / 2.0)
    where q.user_id = uid and q.archived_at is null and q.target_value >= 2
      and q.id in (select s.id from public.scheduled_quests(uid, y) s)
      and not exists (select 1 from public.checkins c where c.quest_id = q.id and c.local_date = y and c.status in ('done','frozen'));
  elsif p_action <> 'reset' then
    raise exception 'unknown action';
  end if;
  update public.profiles set recovery_handled_for = y where id = uid;
  return public.get_stats();
end $$;

-- Hourly: at 4 AM local, mark yesterday's unchecked quests missed; hard mode costs XP.
create or replace function public.close_day_job() returns int
language plpgsql security definer set search_path = '' as $$
declare
  r record;
  y date;
  n int := 0;
  missed_count int;
begin
  for r in select p.id, p.timezone, p.hard_mode from public.profiles p
           where extract(hour from now() at time zone p.timezone) = 4 loop
    y := (now() at time zone r.timezone)::date - 1;
    with ins as (
      insert into public.checkins (quest_id, user_id, local_date, status)
      select s.id, r.id, y, 'missed' from public.scheduled_quests(r.id, y) s
      on conflict (quest_id, local_date) do nothing
      returning quest_id)
    select count(*) into missed_count from ins;
    if r.hard_mode and missed_count > 0 then
      insert into public.xp_events (user_id, source, amount, local_date)
      values (r.id, 'hard_mode_penalty', -15 * missed_count, y);
    end if;
    update public.programs set status = 'completed'
    where user_id = r.id and status = 'active' and (y - start_date) + 1 >= length_days and extended_until is null;
    n := n + missed_count;
  end loop;
  return n;
end $$;
