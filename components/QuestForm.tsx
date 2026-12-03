"use client";

import { useState } from "react";
import { ATTRIBUTES, type Attribute, type Difficulty } from "@/lib/game";
import type { QuestDraft } from "@/lib/templates";

const DAY_LABELS = ["S", "M", "T", "W", "T", "F", "S"];

export const EMPTY_QUEST: QuestDraft = {
  title: "",
  attribute: "momentum",
  target_value: 1,
  unit: "times",
  days_of_week: [0, 1, 2, 3, 4, 5, 6],
  remind_at: "08:00",
  difficulty: "medium",
};

export default function QuestForm({
  initial,
  submitLabel = "Save",
  onSubmit,
  onCancel,
  onArchive,
  busy,
}: {
  initial: QuestDraft;
  submitLabel?: string;
  onSubmit: (q: QuestDraft) => void;
  onCancel?: () => void;
  onArchive?: () => void;
  busy?: boolean;
}) {
  const [q, setQ] = useState<QuestDraft>(initial);
  const [err, setErr] = useState("");
  const set = <K extends keyof QuestDraft>(k: K, v: QuestDraft[K]) => setQ({ ...q, [k]: v });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!q.title.trim()) return setErr("Give the quest a name.");
    if (!(q.target_value > 0)) return setErr("The target must be more than 0.");
    if (q.days_of_week.length === 0) return setErr("Pick at least one day.");
    setErr("");
    onSubmit({ ...q, title: q.title.trim() });
  }

  return (
    <form className="stack" onSubmit={submit}>
      <label className="field">
        <span>Quest</span>
        <input className="input" value={q.title} maxLength={80} onChange={(e) => set("title", e.target.value)} placeholder="Read 10 pages" />
      </label>
      <div className="grid2">
        <label className="field">
          <span>Target</span>
          <input className="input" type="number" min={0.5} step="any" value={q.target_value} onChange={(e) => set("target_value", Number(e.target.value))} />
        </label>
        <label className="field">
          <span>Unit</span>
          <input className="input" value={q.unit} maxLength={20} onChange={(e) => set("unit", e.target.value)} />
        </label>
      </div>
      <label className="field">
        <span>Days</span>
        <div className="days">
          {DAY_LABELS.map((d, i) => (
            <button
              type="button"
              key={i}
              className={q.days_of_week.includes(i) ? "on" : ""}
              aria-label={["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"][i]}
              onClick={() =>
                set("days_of_week", q.days_of_week.includes(i) ? q.days_of_week.filter((x) => x !== i) : [...q.days_of_week, i].sort())
              }
            >
              {d}
            </button>
          ))}
        </div>
      </label>
      <div className="grid2">
        <label className="field">
          <span>Reminder</span>
          <input className="input" type="time" value={q.remind_at} onChange={(e) => set("remind_at", e.target.value)} />
        </label>
        <label className="field">
          <span>Builds</span>
          <select className="input" value={q.attribute} onChange={(e) => set("attribute", e.target.value as Attribute)}>
            {ATTRIBUTES.map((a) => (
              <option key={a.key} value={a.key}>
                {a.label}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className="field">
        <span>Difficulty</span>
        <div className="seg">
          {(["easy", "medium", "hard"] as Difficulty[]).map((d) => (
            <button type="button" key={d} className={q.difficulty === d ? "on" : ""} onClick={() => set("difficulty", d)}>
              {d[0].toUpperCase() + d.slice(1)} · {d === "easy" ? 10 : d === "hard" ? 35 : 20} XP
            </button>
          ))}
        </div>
      </label>
      {err && <p className="error">{err}</p>}
      <button className="btn block" disabled={busy}>
        {busy ? "Saving…" : submitLabel}
      </button>
      {onCancel && (
        <button type="button" className="btn ghost block" onClick={onCancel}>
          Cancel
        </button>
      )}
      {onArchive && (
        <button type="button" className="btn danger block" onClick={onArchive} disabled={busy}>
          Archive this quest
        </button>
      )}
    </form>
  );
}
