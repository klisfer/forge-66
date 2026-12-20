import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { loadCore } from "@/lib/data";
import { addDays, bestStreak, completionRate, dayState, questStreak } from "@/lib/game";
import ProgressView from "@/components/forge/ProgressView";

export const dynamic = "force-dynamic";

export default async function Progress() {
  const supabase = await createClient();
  const { stats, quests, questsLite, checkins } = await loadCore(supabase);
  if (!stats.program) redirect("/welcome");
  const start = stats.program.start_date;
  const today = stats.today;
  const days = Array.from({ length: stats.program.length_days }, (_, i) => addDays(start, i));
  const states = days.map((d) => dayState(d, today, questsLite, checkins, start));

  return (
    <ProgressView
      d={{
        today,
        days,
        states,
        fullDays: states.filter((s) => s === "complete" || s === "frozen").length,
        elapsed: states.filter((s) => s !== "future").length,
        best: bestStreak(today, questsLite, checkins, start),
        streak: stats.day_streak,
        totalXp: stats.total_xp,
        attributes: stats.attributes,
        quests: quests
          .filter((q) => !q.archived_at)
          .map((q) => {
            const lite = questsLite.find((l) => l.id === q.id)!;
            return { id: q.id, title: q.title, rate: completionRate(lite, today, checkins, start), streak: questStreak(lite, today, checkins, start) };
          }),
      }}
    />
  );
}
