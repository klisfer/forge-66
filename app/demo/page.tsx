import TodayClient from "@/app/(app)/today/TodayClient";
import { demoData } from "@/lib/demo";

export const dynamic = "force-dynamic";

export default function DemoToday() {
  const d = demoData();
  const fullDays = d.states.filter((s) => s === "complete" || s === "frozen").length;
  return (
    <TodayClient
      name="Aayush"
      stats={d.stats}
      quests={d.todays}
      initialDone={d.doneToday}
      otherCount={d.quests.length - d.todays.length}
      recovery={null}
      hardMode={false}
      fullDays={fullDays}
      demo
    />
  );
}
