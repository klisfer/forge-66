-- Internal helpers take a user id, so signed-in users must not call them directly
-- (scheduled_quests would otherwise show another user's quests). Only the public RPCs stay callable.
revoke execute on function public.local_today(uuid), public.scheduled_quests(uuid, date), public.day_status(uuid, date),
  public.day_streak(uuid), public.close_day_job(), public.handle_new_user(), public.cron_secret_ok(text)
  from public, anon, authenticated;

-- due_reminders / remove_push_subscription are secret-gated and called by the app server with the anon key.
revoke execute on function public.due_reminders(text), public.remove_push_subscription(text, text) from authenticated;

alter function public.xp_for(text) set search_path = '';
alter function public.level_for(int) set search_path = '';
