import ProgressView from "@/components/forge/ProgressView";
import { demoData } from "@/lib/demo";

export const dynamic = "force-dynamic";

export default function DemoProgress() {
  const d = demoData();
  return (
    <ProgressView
      d={{
        today: d.today,
        days: d.days,
        states: d.states,
        fullDays: d.states.filter((s) => s === "complete" || s === "frozen").length,
        elapsed: d.states.filter((s) => s !== "future").length,
        best: d.best,
        streak: d.stats.day_streak,
        totalXp: d.stats.total_xp,
        attributes: d.stats.attributes,
        quests: d.rates,
      }}
    />
  );
}
