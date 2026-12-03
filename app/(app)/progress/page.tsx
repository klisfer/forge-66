import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { loadCore } from "@/lib/data";
import { ATTRIBUTES, addDays, bestStreak, completionRate, dayState, questStreak } from "@/lib/game";

export const dynamic = "force-dynamic";

export default async function Progress() {
  const supabase = await createClient();
  const { stats, quests, questsLite, checkins } = await loadCore(supabase);
  if (!stats.program) redirect("/welcome");
  const start = stats.program.start_date;
  const today = stats.today;
  const days = Array.from({ length: stats.program.length_days }, (_, i) => addDays(start, i));
  const states = days.map((d) => dayState(d, today, questsLite, checkins, start));
  const complete = states.filter((s) => s === "complete" || s === "frozen").length;
  const elapsed = states.filter((s) => s !== "future").length;
  const best = bestStreak(today, questsLite, checkins, start);
  const maxAttr = Math.max(100, ...Object.values(stats.attributes));

  return (
    <main className="wrap stack">
      <h1>Progress</h1>
      <div className="grid2">
        <div className="stat"><b>{complete}</b><span className="small muted">full days of {elapsed}</span></div>
        <div className="stat"><b>{best}</b><span className="small muted">best streak</span></div>
        <div className="stat"><b>{stats.day_streak}</b><span className="small muted">current streak</span></div>
        <div className="stat"><b>{stats.total_xp}</b><span className="small muted">total XP</span></div>
      </div>

      <div className="card stack">
        <h3>Your 66 days</h3>
        <div className="heat">
          {days.map((d, i) => (
            <i key={d} className={`${states[i]} ${d === today ? "today" : ""}`} title={`Day ${i + 1} · ${d} · ${states[i]}`} />
          ))}
        </div>
        <p className="small muted" style={{ margin: 0 }}>
          <span style={{ color: "var(--ember)" }}>■</span> full day &nbsp;
          <span style={{ color: "var(--frost)" }}>■</span> frozen &nbsp;
          <span style={{ color: "#7a4a24" }}>■</span> partial &nbsp;
          <span style={{ color: "#5a3030" }}>■</span> missed
        </p>
      </div>

      <div className="card stack">
        <h3>By quest</h3>
        {quests.filter((q) => !q.archived_at).map((q) => {
          const lite = questsLite.find((l) => l.id === q.id)!;
          const rate = completionRate(lite, today, checkins, start);
          return (
            <div key={q.id}>
              <div className="row between small">
                <span>{q.title}</span>
                <span className="muted">{rate}% · 🔥{questStreak(lite, today, checkins, start)}</span>
              </div>
              <div className="progress" style={{ marginTop: 6 }}><i style={{ width: `${rate}%` }} /></div>
            </div>
          );
        })}
      </div>

      <div className="card stack">
        <h3>Attribute XP</h3>
        {ATTRIBUTES.map((a) => {
          const v = stats.attributes[a.key] ?? 0;
          return (
            <div key={a.key}>
              <div className="row between small">
                <span>{a.label}</span>
                <span className="muted">{v} XP</span>
              </div>
              <div className="progress" style={{ marginTop: 6 }}><i style={{ width: `${Math.round((v / maxAttr) * 100)}%` }} /></div>
            </div>
          );
        })}
      </div>
    </main>
  );
}
