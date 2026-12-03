import type { SupabaseClient } from "@supabase/supabase-js";
import { localDate, type CheckinLite, type QuestLite } from "./game";

export interface Stats {
  today: string;
  total_xp: number;
  level: number;
  day_streak: number;
  freezes: number;
  attributes: Record<string, number>;
  program: { id: string; start_date: string; length_days: number; day: number } | null;
  today_status: "complete" | "incomplete" | "rest";
}

export interface QuestRow {
  id: string;
  program_id: string;
  title: string;
  attribute: string;
  target_value: number;
  unit: string;
  days_of_week: number[];
  remind_at: string | null;
  difficulty: "easy" | "medium" | "hard";
  archived_at: string | null;
  created_at: string;
}

export interface Profile {
  id: string;
  display_name: string | null;
  timezone: string;
  class: string | null;
  hard_mode: boolean;
  evening_nudge: boolean;
  evening_time: string;
}

export async function loadCore(supabase: SupabaseClient) {
  const [{ data: stats, error: e1 }, { data: profile }, { data: quests }, { data: checkins }] = await Promise.all([
    supabase.rpc("get_stats"),
    supabase.from("profiles").select("*").single(),
    supabase.from("quests").select("*").order("created_at"),
    supabase.from("checkins").select("quest_id, local_date, status, value").order("local_date"),
  ]);
  if (e1) throw new Error(e1.message);
  const tz = (profile as Profile | null)?.timezone ?? "Asia/Kolkata";
  const qs = (quests ?? []) as QuestRow[];
  const lite: QuestLite[] = qs.map((q) => ({
    id: q.id,
    days_of_week: q.days_of_week,
    created_date: localDate(tz, new Date(q.created_at)),
    archived_date: q.archived_at ? localDate(tz, new Date(q.archived_at)) : null,
  }));
  return {
    stats: stats as Stats,
    profile: profile as Profile,
    quests: qs,
    questsLite: lite,
    checkins: (checkins ?? []) as (CheckinLite & { value: number | null })[],
  };
}
