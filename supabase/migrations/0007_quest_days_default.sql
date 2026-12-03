-- Personal-app changes: up to 12 quests, single account.
-- A quest saved without days runs every day (new) or keeps its days (edit), never no days.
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
  if jsonb_array_length(p->'quests') > 12 then raise exception 'up to 12 quests'; end if;

  update public.profiles set timezone = tz, class = coalesce(p->>'class', class),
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
      coalesce(nullif(array(select jsonb_array_elements_text(qq->'days_of_week'))::int[], '{}'), '{0,1,2,3,4,5,6}'),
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
  days int[] := case when p ? 'days_of_week' then array(select jsonb_array_elements_text(p->'days_of_week'))::int[] end;
begin
  if uid is null then raise exception 'not signed in'; end if;
  if days is not null and cardinality(days) = 0 then raise exception 'pick at least one day'; end if;
  if qid is null then
    select id into prog_id from public.programs where user_id = uid and status = 'active';
    if prog_id is null then raise exception 'no active program'; end if;
    if (select count(*) from public.quests where program_id = prog_id and archived_at is null) >= 12 then
      raise exception 'Up to 12 active quests';
    end if;
    insert into public.quests (program_id, user_id, title, attribute, target_value, unit, days_of_week, remind_at, difficulty)
    values (prog_id, uid, left(p->>'title', 80), p->>'attribute', coalesce((p->>'target_value')::numeric, 1),
      coalesce(nullif(p->>'unit', ''), 'times'), coalesce(days, '{0,1,2,3,4,5,6}'), nullif(p->>'remind_at', '')::time, coalesce(p->>'difficulty', 'medium'))
    returning id into qid;
  else
    update public.quests set
      title = left(coalesce(p->>'title', title), 80),
      attribute = coalesce(p->>'attribute', attribute),
      target_value = coalesce((p->>'target_value')::numeric, target_value),
      unit = coalesce(nullif(p->>'unit', ''), unit),
      days_of_week = coalesce(days, days_of_week),
      remind_at = case when p ? 'remind_at' then nullif(p->>'remind_at', '')::time else remind_at end,
      difficulty = coalesce(p->>'difficulty', difficulty),
      archived_at = case when (p->>'archived')::boolean then now() else archived_at end
    where id = qid and user_id = uid;
    if not found then raise exception 'quest not found'; end if;
  end if;
  return qid;
end $$;

-- Personal app: only the first account may be created.
create or replace function public.single_user_only() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from auth.users where id <> new.id) then
    raise exception 'Sign-ups are closed: this is a personal app';
  end if;
  return new;
end $$;
revoke execute on function public.single_user_only() from public, anon, authenticated;
drop trigger if exists single_user_only on auth.users;
create trigger single_user_only before insert on auth.users for each row execute function public.single_user_only();
