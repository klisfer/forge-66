-- Account deletion (Settings) and function grants. Kept separate so the destructive-looking
-- statements are reviewed on their own.
create or replace function public.delete_my_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  delete from auth.users where id = auth.uid();
end $$;

revoke execute on all functions in schema public from public, anon;
grant execute on function public.get_stats(), public.complete_quest(uuid, numeric), public.undo_quest(uuid),
  public.start_program(jsonb), public.save_quest(jsonb), public.get_recovery(), public.resolve_missed_day(text),
  public.delete_my_account(), public.xp_for(text), public.level_for(int) to authenticated;
