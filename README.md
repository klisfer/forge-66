# Forge 66

A personal 66-day reset app for one person. Daily quests come from `lib/plan.ts` and are created on first sign-in;
check-ins earn XP, levels and attribute growth; streaks are forgiving (freezes, shrink a quest, start fresh);
web push reminders. Only one account can exist (a database trigger blocks further sign-ups).

## Change your quests
Edit `MY_QUESTS` in `lib/plan.ts` before the first sign-in, or add and edit quests in the app afterwards.

## Stack
- Next.js 16 App Router (Vercel), React 19, TypeScript
- Supabase: Auth (email + password, magic link), Postgres with RLS, game logic in SECURITY DEFINER RPCs
- Reminders: Supabase Cron (pg_cron + pg_net) calls `POST /api/cron/reminders` every minute; the route asks
  `due_reminders()` what is due and sends Web Push (VAPID). Close-day runs hourly in Postgres (`close_day_job()`).

## Environment (Vercel)
| Key | Notes |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon / publishable key |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY` | Web Push public key |
| `VAPID_PRIVATE_KEY` | Web Push private key (sensitive) |
| `VAPID_SUBJECT` | `mailto:` contact for push services |
| `CRON_SECRET` | optional; the database checks the Vault secret `forge66_cron_secret` either way |

Vault (Supabase): `forge66_cron_secret`, `forge66_reminder_url` (`https://<domain>/api/cron/reminders`).

## Database
Migrations in `supabase/migrations`, applied in order.

## Tests
`npm test` runs Vitest on the XP, level, streak, freeze and timezone rules in `lib/game.ts`.
