-- Re-pay the day bonus after undo + redo on the same day.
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
    -- net bonus, so an undo (which writes a negative entry) followed by a redo pays it again once
    if (select coalesce(sum(amount), 0) from public.xp_events where user_id = uid and source = 'day_bonus' and local_date = today) <= 0 then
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
