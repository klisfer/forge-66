import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { loadCore } from "@/lib/data";
import { ATTRIBUTES, bestStreak, dayState, levelProgress } from "@/lib/game";
import { ACHIEVEMENTS } from "@/lib/achievements";
import { CLASSES } from "@/lib/quiz";
import Radar from "@/components/Radar";

export const dynamic = "force-dynamic";

const ATTR_LEVEL = (xp: number) => Math.floor(Math.sqrt(xp / 20)) + 1;

export default async function Character() {
  const supabase = await createClient();
  const { stats, profile, quests, questsLite, checkins } = await loadCore(supabase);
  if (!stats.program) redirect("/welcome");
  const start = stats.program.start_date;
  const { count: freezesEarned } = await supabase.from("streak_freezes").select("*", { count: "exact", head: true });
  const completeDays = new Set(
    checkins.map((c) => c.local_date).filter((d) => ["complete", "frozen"].includes(dayState(d, stats.today, questsLite, checkins, start)))
  ).size;
  const input = {
    checkins: checkins.filter((c) => c.status === "done").length,
    completeDays,
    dayStreak: stats.day_streak,
    bestStreak: bestStreak(stats.today, questsLite, checkins, start),
    level: stats.level,
    totalXp: stats.total_xp,
    freezesEarned: freezesEarned ?? 0,
    attributes: stats.attributes,
    programDay: stats.program.day,
    hardMode: profile.hard_mode,
    questsCreated: quests.length,
  };
  const lp = levelProgress(stats.total_xp);
  const cls = Object.values(CLASSES).find((c) => c.name === profile.class);
  const attrLevels = Object.fromEntries(ATTRIBUTES.map((a) => [a.key, ATTR_LEVEL(stats.attributes[a.key] ?? 0)]));
  const radarMax = Math.max(5, ...Object.values(attrLevels));
  const unlocked = ACHIEVEMENTS.filter((a) => a.test(input)).length;

  return (
    <main className="wrap stack">
      <div className="center stack">
        <div className="big">⚒️</div>
        <h1 style={{ margin: 0 }}>{profile.display_name || "You"}</h1>
        <p className="muted" style={{ margin: 0 }}>
          Level {lp.level} {profile.class ?? "Adventurer"}
        </p>
        {cls && <p className="small muted">{cls.line}</p>}
        <div className="progress"><i style={{ width: `${lp.pct}%` }} /></div>
        <p className="small muted">{lp.span - lp.into} XP to level {lp.level + 1}</p>
      </div>

      <div className="card">
        <Radar values={attrLevels} max={radarMax} />
        <div className="grid2" style={{ marginTop: 10 }}>
          {ATTRIBUTES.map((a) => (
            <div key={a.key} className="small">
              <b>{a.label}</b> <span className="muted">Lv {attrLevels[a.key]}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="row between">
        <h2 style={{ margin: 0 }}>Achievements</h2>
        <span className="small muted">{unlocked}/{ACHIEVEMENTS.length}</span>
      </div>
      <div className="badges">
        {ACHIEVEMENTS.map((a) => {
          const on = a.test(input);
          return (
            <div key={a.code} className={`badge ${on ? "" : "locked"}`} title={a.detail}>
              <span className="b">{on ? "🏅" : "🔒"}</span>
              <b>{a.title}</b>
              <div className="muted" style={{ fontSize: 10 }}>{a.detail}</div>
            </div>
          );
        })}
      </div>
    </main>
  );
}
