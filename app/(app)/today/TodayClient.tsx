"use client";

import { useRef, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import {
  ATTRIBUTES, DAY_BONUS_XP, STREAK_BONUS_XP, levelFor, levelProgress, rankFor, xpFor, zoneIndex, ZONES, HEAT_PER_DAY,
  type Difficulty,
} from "@/lib/game";
import type { Stats } from "@/lib/data";
import HeatHero from "@/components/forge/HeatHero";
import { ATTR_STYLE } from "@/components/forge/attr";
import { useCountUp } from "@/components/forge/useCountUp";

export interface TodayQuest {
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
interface Burst {
  id: number;
  questId: string;
  text: string;
}
interface Celebration {
  xp: number;
  levelUp: boolean;
  level: number;
  streak: number;
  day: number;
  zoneUp: string | null;
}

export default function TodayClient(props: {
  name: string;
  stats: Stats;
  quests: TodayQuest[];
  initialDone: string[];
  otherCount: number;
  recovery: Recovery | null;
  hardMode: boolean;
  fullDays: number;
  /** Demo mode plays the loop locally with sample data and never touches the database. */
  demo?: boolean;
}) {
  const router = useRouter();
  const [stats, setStats] = useState(props.stats);
  const [done, setDone] = useState(new Set(props.initialDone));
  const [fullDays, setFullDays] = useState(props.fullDays);
  const [celebrate, setCelebrate] = useState<Celebration | null>(null);
  const [recovery, setRecovery] = useState(props.recovery);
  const [bursts, setBursts] = useState<Burst[]>([]);
  const [shake, setShake] = useState(false);
  const [err, setErr] = useState("");
  const [, startTransition] = useTransition();
  const burstId = useRef(0);
  const lp = levelProgress(stats.total_xp);
  const xpShown = useCountUp(stats.total_xp);
  const program = stats.program!;
  const total = props.quests.length;
  const doneCount = props.quests.filter((q) => done.has(q.id)).length;
  const allDone = total > 0 && doneCount === total;
  const dayXp = props.quests.reduce((n, q) => n + xpFor(q.difficulty), 0) + DAY_BONUS_XP;
  const leftXp = props.quests.filter((q) => !done.has(q.id)).reduce((n, q) => n + xpFor(q.difficulty), 0) + DAY_BONUS_XP;
  const initial = new Set(props.initialDone);
  // A quest's streak already counts today if it was done when the page loaded.
  const liveStreak = (q: TodayQuest) => q.streak + (done.has(q.id) ? 1 : 0) - (initial.has(q.id) ? 1 : 0);

  function burst(questId: string, text: string) {
    const id = ++burstId.current;
    setBursts((b) => [...b, { id, questId, text }]);
    setTimeout(() => setBursts((b) => b.filter((x) => x.id !== id)), 1100);
  }

  function dayForged(prevXp: number, newXp: number, streak: number, newFull: number) {
    const before = zoneIndex(newFull - 1);
    const after = zoneIndex(newFull);
    setCelebrate({
      xp: dayXp + (streak > 0 && streak % 7 === 0 ? STREAK_BONUS_XP : 0),
      levelUp: levelFor(newXp) > levelFor(prevXp),
      level: levelFor(newXp),
      streak,
      day: Math.min(program.day, program.length_days),
      zoneUp: after > before ? ZONES[after].name : null,
    });
  }

  async function toggle(q: TodayQuest) {
    setErr("");
    const wasDone = done.has(q.id);
    const next = new Set(done);
    if (wasDone) next.delete(q.id);
    else next.add(q.id);
    const nowAll = total > 0 && props.quests.every((x) => next.has(x.id));
    const wasAll = allDone;
    setDone(next);
    if (!wasDone) {
      burst(q.id, `+${xpFor(q.difficulty)} XP`);
      setShake(true);
      setTimeout(() => setShake(false), 260);
      if (typeof navigator !== "undefined" && "vibrate" in navigator) navigator.vibrate?.(18);
    }

    if (props.demo) {
      // Same numbers as the database rules, played locally.
      const delta = (wasDone ? -1 : 1) * xpFor(q.difficulty);
      let xp = Math.max(0, stats.total_xp + delta);
      let streak = stats.day_streak;
      let full = fullDays;
      if (nowAll && !wasAll) {
        streak += 1;
        full += 1;
        xp += DAY_BONUS_XP + (streak % 7 === 0 ? STREAK_BONUS_XP : 0);
        dayForged(stats.total_xp, xp, streak, full);
      } else if (wasAll && !nowAll) {
        xp = Math.max(0, xp - DAY_BONUS_XP - (streak % 7 === 0 ? STREAK_BONUS_XP : 0));
        streak = Math.max(0, streak - 1);
        full = Math.max(0, full - 1);
      }
      let freezes = stats.freezes;
      if (nowAll && !wasAll && streak % 7 === 0 && !props.hardMode && freezes < 2) freezes += 1;
      setFullDays(full);
      setStats((s) => ({ ...s, total_xp: xp, level: levelFor(xp), day_streak: streak, freezes }));
      return;
    }

    const supabase = createClient();
    const prevXp = stats.total_xp;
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
    const d = data as Stats & { day_complete?: boolean; xp_gained?: number };
    setStats(d);
    if (nowAll && !wasAll && d.day_complete) {
      setFullDays(fullDays + 1);
      dayForged(prevXp, d.total_xp, d.day_streak, fullDays + 1);
    } else if (wasAll && !nowAll) {
      setFullDays(Math.max(0, fullDays - 1));
    }
    startTransition(() => router.refresh());
  }

  async function resolve(action: "freeze" | "shrink" | "reset") {
    setErr("");
    if (props.demo) return setRecovery(null);
    const { data, error } = await createClient().rpc("resolve_missed_day", { p_action: action });
    if (error) return setErr(error.message);
    setStats(data as Stats);
    setRecovery(null);
    startTransition(() => router.refresh());
  }

  const attrLabel = (k: string) => ATTRIBUTES.find((a) => a.key === k)?.label ?? k;
  const zoneKey = ZONES[zoneIndex(fullDays)].key;
  const toWeek = 7 - (stats.day_streak % 7);

  return (
    <div className={`forge z-${zoneKey} ${shake ? "shake" : ""}`}>
      <main className="wrap stack">
        {props.demo && (
          <div className="demo-flag">
            Preview with sample progress. Tap quests to play the loop; nothing is saved.
          </div>
        )}

        <HeatHero fullDays={fullDays} day={program.day} length={program.length_days} />

        <section className="rank">
          <div className="rank-badge">{lp.level}</div>
          <div className="rank-body">
            <div className="row between">
              <b>{rankFor(lp.level)}</b>
              <span className="label">{xpShown} XP</span>
            </div>
            <div className="xpbar">
              <i style={{ width: `${lp.pct}%` }} />
            </div>
            <div className="row between">
              <span className="label">
                {lp.span - lp.into} XP to {rankFor(lp.level + 1) === rankFor(lp.level) ? `level ${lp.level + 1}` : rankFor(lp.level + 1)}
              </span>
              <span className="label">{"❄".repeat(stats.freezes) || "no freezes"}</span>
            </div>
          </div>
          <div className="flame" title="Day streak">
            <span className={stats.day_streak > 0 ? "lit" : ""}>🔥</span>
            <b>{stats.day_streak}</b>
          </div>
        </section>

        {recovery && recovery.missed.length > 0 && (
          <div className="card stack slip">
            <h3>The iron cooled a little yesterday.</h3>
            <p className="small muted">
              You missed {recovery.missed.map((m) => m.title).join(", ")}. One missed day doesn&apos;t undo a habit. Choose how to carry on:
            </p>
            {!recovery.hard_mode && (
              <button className="btn block" disabled={recovery.freezes < 1} onClick={() => resolve("freeze")}>
                ❄ Use a streak freeze {recovery.freezes < 1 ? "(none left)" : `(${recovery.freezes} left)`}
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

        <section>
          <div className="row between">
            <span className="label">Today&apos;s strikes</span>
            <span className="label">
              {doneCount}/{total} · {allDone ? "day forged" : `+${leftXp} XP left today`}
            </span>
          </div>
          <div className="combo">
            {props.quests.map((q) => (
              <i key={q.id} className={done.has(q.id) ? "on" : ""} />
            ))}
          </div>
        </section>

        {total === 0 && (
          <div className="card muted small">
            Nothing scheduled today. Let the forge rest{props.otherCount ? "; your quests are back tomorrow" : ""}.
          </div>
        )}

        <div className="strikes">
          {props.quests.map((q) => {
            const on = done.has(q.id);
            const st = ATTR_STYLE[q.attribute] ?? ATTR_STYLE.momentum;
            return (
              <div key={q.id} className={`strike ${on ? "done" : ""} d-${q.difficulty}`} style={{ ["--attr" as string]: st.color }}>
                <button
                  className="anvil"
                  aria-label={on ? `Undo ${q.title}` : `Complete ${q.title}`}
                  onClick={() => toggle(q)}
                >
                  <span className="glyph">{on ? "✓" : st.glyph}</span>
                  {on && (
                    <span className="sparks" aria-hidden>
                      {Array.from({ length: 8 }, (_, i) => (
                        <i key={i} style={{ ["--a" as string]: `${i * 45}deg` }} />
                      ))}
                    </span>
                  )}
                </button>
                {props.demo ? (
                  <div className="meta">
                    <b>{q.title}</b>
                    <span>
                      {attrLabel(q.attribute)}
                      {q.remind_at ? ` · ${q.remind_at.slice(0, 5)}` : ""}
                      {liveStreak(q) > 1 ? ` · 🔥${liveStreak(q)}` : ""}
                    </span>
                  </div>
                ) : (
                  <Link href={`/quests/${q.id}`} className="meta">
                    <b>{q.title}</b>
                    <span>
                      {attrLabel(q.attribute)}
                      {q.remind_at ? ` · ${q.remind_at.slice(0, 5)}` : ""}
                      {liveStreak(q) > 1 ? ` · 🔥${liveStreak(q)}` : ""}
                    </span>
                  </Link>
                )}
                <span className="xp-chip">+{xpFor(q.difficulty)}</span>
                {bursts
                  .filter((b) => b.questId === q.id)
                  .map((b) => (
                    <span key={b.id} className="float-xp">
                      {b.text}
                    </span>
                  ))}
              </div>
            );
          })}
        </div>

        {!props.demo && (
          <div className="row between">
            <span />
            <Link href="/quests/new" className="small">
              + Add a quest
            </Link>
          </div>
        )}

        <section className="next-up">
          <span className="label">Next milestone</span>
          <p>
            {stats.day_streak > 0 && toWeek === 7
              ? "You just hit a 7-day milestone."
              : `${toWeek} more full ${toWeek === 1 ? "day" : "days"} to a ${stats.day_streak + toWeek}-day streak: +${STREAK_BONUS_XP} XP${props.hardMode ? "" : " and a streak freeze"}.`}{" "}
            Each full day adds {HEAT_PER_DAY}° of heat.
          </p>
        </section>

        {err && <p className="error">{err}</p>}
      </main>

      {celebrate && (
        <div className="overlay" onClick={() => setCelebrate(null)}>
          <div className="forged">
            <span className="label">Day {celebrate.day} of 66</span>
            <div className="forged-title pop">Forged.</div>
            <div className="forged-stats">
              <div>
                <b>+{celebrate.xp}</b>
                <span className="label">XP</span>
              </div>
              <div>
                <b>+{HEAT_PER_DAY}°</b>
                <span className="label">heat</span>
              </div>
              <div>
                <b>{celebrate.streak}</b>
                <span className="label">day streak</span>
              </div>
            </div>
            {celebrate.zoneUp && <p className="forged-note">New zone: {celebrate.zoneUp}</p>}
            {celebrate.levelUp && (
              <p className="forged-note">
                Level {celebrate.level}: {rankFor(celebrate.level)}
              </p>
            )}
            {celebrate.streak > 0 && celebrate.streak % 7 === 0 && (
              <p className="forged-note">7-day milestone: +{STREAK_BONUS_XP} XP{props.hardMode ? "" : " and a streak freeze"}.</p>
            )}
            <button className="btn block" onClick={() => setCelebrate(null)}>
              Back to the forge
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
