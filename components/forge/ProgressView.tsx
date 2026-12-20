import {
  ACHIEVEMENTS, ATTRIBUTES, PROGRAM_DAYS, ZONES, earnedAchievements, heatFor, levelProgress, zoneIndex, type DayState,
} from "@/lib/game";
import { ATTR_STYLE } from "./attr";

export interface ProgressData {
  today: string;
  days: string[];
  states: DayState[];
  fullDays: number;
  elapsed: number;
  best: number;
  streak: number;
  totalXp: number;
  attributes: Record<string, number>;
  quests: { id: string; title: string; rate: number; streak: number }[];
}

export default function ProgressView({ d }: { d: ProgressData }) {
  const zi = zoneIndex(d.fullDays);
  const earned = earnedAchievements({ totalXp: d.totalXp, fullDays: d.fullDays, bestStreak: d.best });
  return (
    <div className={`forge z-${ZONES[zi].key}`}>
      <main className="wrap stack">
        <div className="hero-top" style={{ paddingTop: 8 }}>
          <span className="label">The forge map</span>
          <span className="label">{heatFor(d.fullDays)}°C · {ZONES[zi].name}</span>
        </div>

        <div className="grid4">
          <div className="stat"><b>{d.fullDays}</b><span className="label">full days</span></div>
          <div className="stat"><b>{d.streak}</b><span className="label">streak</span></div>
          <div className="stat"><b>{d.best}</b><span className="label">best</span></div>
          <div className="stat"><b>{d.totalXp}</b><span className="label">XP</span></div>
        </div>

        <section className="card stack">
          <h3>Heat track</h3>
          <p className="small muted" style={{ margin: 0 }}>
            Every full day fills one slot. Fill a row to reach the next heat.
          </p>
          <div className="track">
            {ZONES.map((z, i) => {
              const to = i + 1 < ZONES.length ? ZONES[i + 1].fromDays : PROGRAM_DAYS;
              const slots = to - z.fromDays;
              const locked = i > zi;
              return (
                <div key={z.key} className={`track-row t-${z.key} ${locked ? "locked" : ""} ${i === zi ? "current" : ""}`}>
                  <div className="track-head">
                    <span>{z.name}</span>
                    <span className="label">{locked ? `🔒 at ${z.fromDays} days` : `${heatFor(z.fromDays)}°`}</span>
                  </div>
                  <div className="slots">
                    {Array.from({ length: slots }, (_, k) => {
                      const n = z.fromDays + k;
                      return <i key={k} className={`${n < d.fullDays ? "lit" : ""} ${n === d.fullDays ? "you" : ""}`} />;
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="card stack">
          <h3>Character</h3>
          {ATTRIBUTES.map((a) => {
            const v = d.attributes[a.key] ?? 0;
            const lp = levelProgress(v);
            const st = ATTR_STYLE[a.key];
            return (
              <div key={a.key} className="attr" style={{ ["--attr" as string]: st.color }}>
                <span className="attr-glyph">{st.glyph}</span>
                <div style={{ flex: 1 }}>
                  <div className="row between small">
                    <span>
                      {a.label} <span className="muted">· lv {lp.level}</span>
                    </span>
                    <span className="muted">{v} XP</span>
                  </div>
                  <div className="attr-bar"><i style={{ width: `${v === 0 ? 0 : lp.pct}%` }} /></div>
                </div>
              </div>
            );
          })}
        </section>

        <section className="card stack">
          <h3>Achievements · {earned.size}/{ACHIEVEMENTS.length}</h3>
          <div className="badges">
            {ACHIEVEMENTS.map((a) => (
              <div key={a.key} className={`badge ${earned.has(a.key) ? "" : "locked"}`} title={a.how}>
                <span className="b">{a.icon}</span>
                {a.name}
                <span className="badge-how">{a.how}</span>
              </div>
            ))}
          </div>
        </section>

        <section className="card stack">
          <h3>Your 66 days</h3>
          <div className="heat">
            {d.days.map((day, i) => (
              <i key={day} className={`${d.states[i]} ${day === d.today ? "today" : ""}`} title={`Day ${i + 1} · ${day} · ${d.states[i]}`} />
            ))}
          </div>
          <p className="small muted" style={{ margin: 0 }}>
            <span style={{ color: "var(--ember)" }}>■</span> full day &nbsp;
            <span style={{ color: "var(--frost)" }}>■</span> frozen &nbsp;
            <span style={{ color: "#7a4a24" }}>■</span> partial &nbsp;
            <span style={{ color: "#5a3030" }}>■</span> missed
          </p>
        </section>

        <section className="card stack">
          <h3>By quest</h3>
          {d.quests.map((q) => (
            <div key={q.id}>
              <div className="row between small">
                <span>{q.title}</span>
                <span className="muted">{q.rate}% · 🔥{q.streak}</span>
              </div>
              <div className="progress" style={{ marginTop: 6 }}><i style={{ width: `${q.rate}%` }} /></div>
            </div>
          ))}
        </section>
      </main>
    </div>
  );
}
