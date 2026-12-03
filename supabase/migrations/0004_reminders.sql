-- Reminders: Supabase Cron calls the app's /api/cron/reminders every minute; the app asks
-- due_reminders() what to send. Both sides check a shared secret kept in Vault.
create extension if not exists pg_cron;
create extension if not exists pg_net;

create or replace function public.cron_secret_ok(p_secret text) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_secret is not null and exists (
    select 1 from vault.decrypted_secrets where name = 'forge66_cron_secret' and decrypted_secret = p_secret)
$$;

-- Returns one row per notification to send, and logs it so it is sent once.
create or replace function public.due_reminders(p_secret text)
returns table (user_id uuid, kind text, title text, body text, tag text, subs jsonb)
language plpgsql security definer set search_path = '' as $$
#variable_conflict use_column
declare
  r record;
  q record;
  local_now timestamp;
  today date;
  sent_today int;
  left_count int;
  left_titles text;
  sub_json jsonb;
begin
  if not public.cron_secret_ok(p_secret) then raise exception 'forbidden'; end if;

  for r in select p.* from public.profiles p
           where exists (select 1 from public.push_subscriptions s where s.user_id = p.id) loop
    local_now := now() at time zone r.timezone;
    today := local_now::date;
    select count(*) into sent_today from public.reminder_log l where l.user_id = r.id and l.local_date = today;
    if sent_today >= 4 then continue; end if;
    select jsonb_agg(jsonb_build_object('endpoint', s.endpoint, 'p256dh', s.p256dh, 'auth', s.auth))
      into sub_json from public.push_subscriptions s where s.user_id = r.id;

    -- per-quest reminders, tolerant of a missed cron tick (5-minute window)
    for q in select s.* from public.scheduled_quests(r.id, today) s
             where s.archived_at is null and s.remind_at is not null
               and s.remind_at <= local_now::time
               and s.remind_at > (local_now - interval '5 minutes')::time
               and not exists (select 1 from public.checkins c where c.quest_id = s.id and c.local_date = today and c.status in ('done','frozen'))
             order by s.remind_at loop
      exit when sent_today >= 4;
      begin
        insert into public.reminder_log (user_id, quest_id, local_date, kind) values (r.id, q.id, today, 'quest');
      exception when unique_violation then continue;
      end;
      sent_today := sent_today + 1;
      user_id := r.id; kind := 'quest'; tag := 'quest-' || q.id;
      title := q.title;
      body := 'Time for this one: ' || trim(to_char(q.target_value, 'FM999999990.##')) || ' ' || q.unit || '. Tap to check it off.';
      subs := sub_json;
      return next;
    end loop;

    -- evening "close your day" nudge
    if r.evening_nudge and sent_today < 4
       and r.evening_time <= local_now::time and r.evening_time > (local_now - interval '10 minutes')::time then
      select count(*), string_agg(s.title, ', ' order by s.remind_at nulls last)
        into left_count, left_titles
        from public.scheduled_quests(r.id, today) s
        where s.archived_at is null
          and not exists (select 1 from public.checkins c where c.quest_id = s.id and c.local_date = today and c.status in ('done','frozen'));
      if left_count > 0 then
        begin
          insert into public.reminder_log (user_id, local_date, kind) values (r.id, today, 'evening');
          user_id := r.id; kind := 'evening'; tag := 'evening';
          title := 'Close your day';
          body := left_count || ' left: ' || left_titles || '. Keep the streak alive.';
          subs := sub_json;
          return next;
        exception when unique_violation then null;
        end;
      end if;
    end if;
  end loop;
end $$;

create or replace function public.remove_push_subscription(p_secret text, p_endpoint text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.cron_secret_ok(p_secret) then raise exception 'forbidden'; end if;
  delete from public.push_subscriptions where endpoint = p_endpoint;
end $$;

revoke execute on function public.cron_secret_ok(text), public.due_reminders(text), public.remove_push_subscription(text, text) from public;
grant execute on function public.due_reminders(text), public.remove_push_subscription(text, text) to anon, authenticated;
