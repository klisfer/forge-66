"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { ATTRIBUTES, levelProgress, xpFor, type Difficulty } from "@/lib/game";
import type { Stats } from "@/lib/data";

interface Q {
  id: string;
  title: string;
  attribute: string;
  target_value: number;
  unit: string;
  remind_at: string | null;
  difficulty: Difficulty;
  streak: number;
}
interface Recovery {
  date: string;
  freezes: number;
  hard_mode: boolean;
  missed: { id: string; title: string; target_value: number; unit: string }[];
}

export default function TodayClient(props: {
  name: string;
  stats: Stats;
  level: ReturnType<typeof levelProgress>;
  card: { category: string; text: string };
  quests: Q[];
  initialDone: string[];
  otherCount: number;
  recovery: Recovery | null;
  hardMode: boolean;
}) {
  const router = useRouter();
  const [stats, setStats] = useState(props.stats);
  const [done, setDone] = useState(new Set(props.initialDone));
  const [celebrate, setCelebrate] = useState<null | { xp: number; levelUp: boolean; level: number; streak: number }>(null);
  const [recovery, setRecovery] = useState(props.recovery);
  const [err, setErr] = useState("");
  const [, startTransition] = useTransition();
  const lp = levelProgress(stats.total_xp);
  const program = stats.program!;
  const allDone = props.quests.length > 0 && props.quests.every((q) => done.has(q.id));

  async function toggle(q: Q) {
    setErr("");
    const supabase = createClient();
    const wasDone = done.has(q.id);
    const next = new Set(done);
    if (wasDone) next.delete(q.id);
    else next.add(q.id);
    setDone(next); // optimistic
    setStats((s) => ({ ...s, total_xp: Math.max(0, s.total_xp + (wasDone ? -xpFor(q.difficulty) : xpFor(q.difficulty))) }));
    const { data, error } = wasDone
      ? await supabase.rpc("undo_quest", { p_quest_id: q.id })
      : await supabase.rpc("complete_quest", { p_quest_id: q.id });
    if (error) {
      setDone(done);
      setStats(stats);
      setErr(error.message);
      return;
    }
    setStats(data as Stats);
    if (!wasDone && (data as { day_complete?: boolean }).day_complete && (data as { xp_gained: number }).xp_gained > xpFor(q.difficulty)) {
      const d = data as Stats & { xp_gained: number; leveled_up: boolean };
      const dayXp = props.quests.reduce((n, x) => n + xpFor(x.difficulty), 0) + (d.xp_gained - xpFor(q.difficulty));
      setCelebrate({ xp: dayXp, levelUp: d.leveled_up, level: d.level, streak: d.day_streak });
    }
    startTransition(() => router.refresh());
  }

  async function resolve(action: "freeze" | "shrink" | "reset") {
    setErr("");
    const { data, error } = await createClient().rpc("resolve_missed_day", { p_action: action });
    if (error) return setErr(error.message);
    setStats(data as Stats);
    setRecovery(null);
    startTransition(() => router.refresh());
  }

  const attrLabel = (k: string) => ATTRIBUTES.find((a) => a.key === k)?.label ?? k;

  return (
    <main className="wrap stack">
      <div className="row between">
        <div>
          <span className="small muted">{props.name ? `Hi ${props.name}` : "Today"}</span>
          <h1 style={{ margin: 0 }}>
            Day <span className="ember-text">{Math.min(program.day, program.length_days)}</span> of {program.length_days}
          </h1>
        </div>
        <div className="center">
          <div style={{ fontSize: 26 }}>🔥 {stats.day_streak}</div>
          <span className="small muted">day streak</span>
        </div>
      </div>

      <div className="card">
        <div className="row between small">
          <b>Level {lp.level}</b>
          <span className="muted">
            {lp.into}/{lp.span} XP · ❄️ {stats.freezes} {stats.freezes === 1 ? "freeze" : "freezes"}
          </span>
        </div>
        <div className="progress" style={{ marginTop: 8 }}>
          <i style={{ width: `${lp.pct}%` }} />
        </div>
      </div>

      {recovery && recovery.missed.length > 0 && (
        <div className="card stack" style={{ borderColor: "#5a3a1a" }}>
          <h3>Yesterday slipped. That&apos;s okay.</h3>
          <p className="small muted">
            You missed {recovery.missed.map((m) => m.title).join(", ")}. One missed day doesn&apos;t undo a habit. Choose how to carry on:
          </p>
          {!recovery.hard_mode && (
            <button className="btn block" disabled={recovery.freezes < 1} onClick={() => resolve("freeze")}>
              ❄️ Use a streak freeze {recovery.freezes < 1 ? "(none left)" : `(${recovery.freezes} left)`}
            </button>
          )}
          <button className="btn ghost block" onClick={() => resolve("shrink")}>
            Make those quests half as big
          </button>
          <button className="btn ghost block" onClick={() => resolve("reset")}>
            Start fresh today
          </button>
        </div>
      )}

      <div className="row between" style={{ marginTop: 8 }}>
        <h2 style={{ margin: 0 }}>Today&apos;s quests</h2>
        <Link href="/quests/new" className="small">
          + Add
        </Link>
      </div>
      {props.quests.length === 0 && (
        <div className="card muted small">
          Nothing scheduled today. Enjoy the rest day{props.otherCount ? ", your quests are back tomorrow" : ""}.
        </div>
      )}
      {props.quests.map((q) => {
        const on = done.has(q.id);
        return (
          <div key={q.id} className={`quest ${on ? "done" : ""}`}>
            <button className={`check ${on ? "pop" : ""}`} aria-label={on ? `Undo ${q.title}` : `Complete ${q.title}`} onClick={() => toggle(q)}>
              {on ? "✓" : ""}
            </button>
            <Link href={`/quests/${q.id}`} className="meta" style={{ color: "inherit" }}>
              <b>{q.title}</b>
              <span>
                {q.target_value} {q.unit} · {attrLabel(q.attribute)} · +{xpFor(q.difficulty)} XP
                {q.remind_at ? ` · ${q.remind_at.slice(0, 5)}` : ""}
                {q.streak > 1 ? ` · 🔥${q.streak}` : ""}
              </span>
            </Link>
          </div>
        );
      })}
      {allDone && <p className="ok center">All done for today. Come back tomorrow to keep the fire going.</p>}
      {err && <p className="error">{err}</p>}

      <div className="card" style={{ marginTop: 8 }}>
        <span className="pill">{props.card.category} · today&apos;s card</span>
        <p style={{ marginTop: 10, fontSize: 17 }}>{props.card.text}</p>
      </div>

      {celebrate && (
        <div className="overlay" onClick={() => setCelebrate(null)}>
          <div className="card stack">
            <div className="big pop">{celebrate.levelUp ? "⚒️" : "🔥"}</div>
            <h2>{celebrate.levelUp ? `Level ${celebrate.level}!` : "Day complete"}</h2>
            <p className="muted">
              +{celebrate.xp} XP today · {celebrate.streak}-day streak
            </p>
            {celebrate.streak > 0 && celebrate.streak % 7 === 0 && (
              <p className="small ok">7-day milestone: +50 XP{props.hardMode ? "" : " and a streak freeze"}.</p>
            )}
            <button
              className="btn block"
              onClick={(e) => {
                e.stopPropagation();
                const text = `Day ${program.day} of 66 done on Forge 66. ${celebrate.streak}-day streak 🔥`;
                if (navigator.share) navigator.share({ text, url: location.origin }).catch(() => {});
                else navigator.clipboard?.writeText(`${text} ${location.origin}`);
                setCelebrate(null);
              }}
            >
              Share it
            </button>
            <button className="btn ghost block" onClick={() => setCelebrate(null)}>
              Close
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
