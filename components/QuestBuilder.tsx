"use client";

import { useState } from "react";
import QuestForm, { EMPTY_QUEST } from "./QuestForm";
import { ATTRIBUTES } from "@/lib/game";
import { TEMPLATES, toDraft, type QuestDraft } from "@/lib/templates";

export const MAX_QUESTS = 5;

export function describe(q: Pick<QuestDraft, "target_value" | "unit" | "days_of_week" | "remind_at">) {
  const days = q.days_of_week.length === 7 ? "Every day" : q.days_of_week.length === 5 && !q.days_of_week.includes(0) && !q.days_of_week.includes(6) ? "Weekdays" : `${q.days_of_week.length} days a week`;
  return `${q.target_value} ${q.unit} · ${days}${q.remind_at ? ` · ${q.remind_at.slice(0, 5)}` : ""}`;
}

export default function QuestBuilder({ quests, onChange }: { quests: QuestDraft[]; onChange: (q: QuestDraft[]) => void }) {
  const [editing, setEditing] = useState<number | "new" | null>(null);
  const [adding, setAdding] = useState(false);

  if (editing !== null) {
    const initial = editing === "new" ? EMPTY_QUEST : quests[editing];
    return (
      <div className="card">
        <QuestForm
          initial={initial}
          submitLabel={editing === "new" ? "Add quest" : "Save quest"}
          onCancel={() => setEditing(null)}
          onArchive={editing === "new" ? undefined : () => { onChange(quests.filter((_, j) => j !== editing)); setEditing(null); }}
          onSubmit={(q) => {
            onChange(editing === "new" ? [...quests, q] : quests.map((x, j) => (j === editing ? q : x)));
            setEditing(null);
          }}
        />
      </div>
    );
  }

  if (adding) {
    const unused = TEMPLATES.filter((t) => !quests.some((q) => q.template_id === t.template_id));
    return (
      <div className="stack">
        <div className="row between">
          <h3 style={{ margin: 0 }}>Add a quest</h3>
          <button className="btn ghost sm" onClick={() => setAdding(false)}>Done</button>
        </div>
        {unused.map((t) => (
          <button
            key={t.template_id}
            className="option"
            onClick={() => {
              onChange([...quests, toDraft(t)]);
              setAdding(false);
            }}
          >
            <b>{t.title}</b>
            <span className="small muted" style={{ display: "block" }}>
              {ATTRIBUTES.find((a) => a.key === t.attribute)!.label} · {t.difficulty}
            </span>
          </button>
        ))}
        <button className="btn ghost block" onClick={() => { setAdding(false); setEditing("new"); }}>
          Write my own
        </button>
      </div>
    );
  }

  return (
    <div className="stack">
      {quests.map((q, j) => (
        <button key={j} className="option" onClick={() => setEditing(j)}>
          <div className="row between">
            <b>{q.title}</b>
            <span className="pill">{ATTRIBUTES.find((a) => a.key === q.attribute)!.label}</span>
          </div>
          <span className="small muted">{describe(q)} · {q.difficulty}</span>
        </button>
      ))}
      {quests.length < MAX_QUESTS && (
        <button className="btn ghost block" onClick={() => setAdding(true)}>
          + Add a quest ({quests.length}/{MAX_QUESTS})
        </button>
      )}
    </div>
  );
}
