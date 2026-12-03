import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { loadCore } from "@/lib/data";
import { isScheduled, levelProgress, questStreak } from "@/lib/game";
import { cardFor } from "@/lib/cards";
import TodayClient from "./TodayClient";

export const dynamic = "force-dynamic";

export default async function Today() {
  const supabase = await createClient();
  const core = await loadCore(supabase);
  const { stats, profile, quests, questsLite, checkins } = core;
  if (!stats.program) redirect("/welcome");

  const today = stats.today;
  const start = stats.program.start_date;
  const active = quests.filter((q) => !q.archived_at);
  const todays = active
    .filter((q) => isScheduled(questsLite.find((l) => l.id === q.id)!, today, start))
    .sort((a, b) => (a.remind_at ?? "99").localeCompare(b.remind_at ?? "99"));
  const doneIds = checkins.filter((c) => c.local_date === today && c.status === "done").map((c) => c.quest_id);
  const { data: recovery } = await supabase.rpc("get_recovery");

  return (
    <TodayClient
      name={profile.display_name ?? ""}
      stats={stats}
      level={levelProgress(stats.total_xp)}
      card={cardFor(today)}
      quests={todays.map((q) => ({
        id: q.id,
        title: q.title,
        attribute: q.attribute,
        target_value: q.target_value,
        unit: q.unit,
        remind_at: q.remind_at,
        difficulty: q.difficulty,
        streak: questStreak(questsLite.find((l) => l.id === q.id)!, today, checkins, start),
      }))}
      initialDone={doneIds}
      otherCount={active.length - todays.length}
      recovery={recovery}
      hardMode={profile.hard_mode}
    />
  );
}
