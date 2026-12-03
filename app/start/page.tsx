"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { QUESTIONS, assess, suggestQuests, type Answers } from "@/lib/quiz";
import { ATTRIBUTES } from "@/lib/game";
import { loadDraft, saveDraft } from "@/lib/draft";
import Radar from "@/components/Radar";
import QuestBuilder from "@/components/QuestBuilder";
import type { QuestDraft } from "@/lib/templates";

type Step = "quiz" | "result" | "plan";

export default function Start() {
  const router = useRouter();
  const [answers, setAnswers] = useState<Answers>({});
  const [i, setI] = useState(0);
  const [step, setStep] = useState<Step>("quiz");
  const [quests, setQuests] = useState<QuestDraft[]>([]);

  useEffect(() => {
    const d = loadDraft();
    if (d?.answers) {
      setAnswers(d.answers);
      const done = QUESTIONS.findIndex((q) => !d.answers[q.id]);
      if (done === -1) {
        setStep(d.quests?.length ? "plan" : "result");
        if (d.quests) setQuests(d.quests);
      } else setI(done);
    }
  }, []);

  const assessment = useMemo(() => (step === "quiz" ? null : assess(answers)), [step, answers]);
  const q = QUESTIONS[i];

  function pick(value: string) {
    const next = { ...answers, [q.id]: value };
    setAnswers(next);
    saveDraft({ answers: next });
    if (i + 1 < QUESTIONS.length) setTimeout(() => setI(i + 1), 150);
    else {
      const a = assess(next);
      const qs = suggestQuests(a);
      setQuests(qs);
      saveDraft({ answers: next, assessment: a, quests: qs });
      setStep("result");
    }
  }

  if (step === "quiz") {
    return (
      <main className="wrap stack">
        <div className="row between">
          <button className="btn ghost sm" onClick={() => (i > 0 ? setI(i - 1) : router.push("/"))}>
            Back
          </button>
          <span className="small muted">
            {i + 1} of {QUESTIONS.length}
          </span>
        </div>
        <div className="progress">
          <i style={{ width: `${((i + 1) / QUESTIONS.length) * 100}%` }} />
        </div>
        <h2 style={{ marginTop: 24 }}>{q.prompt}</h2>
        <div>
          {q.options.map((o) => (
            <button key={o.value} className={`option ${answers[q.id] === o.value ? "on" : ""}`} onClick={() => pick(o.value)}>
              {o.label}
            </button>
          ))}
        </div>
      </main>
    );
  }

  if (step === "result" && assessment) {
    const label = (k: string) => ATTRIBUTES.find((a) => a.key === k)!.label;
    return (
      <main className="wrap stack">
        <span className="pill">Your starting point</span>
        <h1>
          You&apos;re a <span className="ember-text">{assessment.className}</span>
        </h1>
        <p className="muted">{assessment.classLine}</p>
        <div className="card">
          <Radar values={assessment.attributes} />
        </div>
        <div className="grid2">
          <div className="card">
            <h3>Strengths</h3>
            {assessment.strengths.map((s) => (
              <p className="small" key={s} style={{ margin: 0 }}>
                {label(s)}
              </p>
            ))}
          </div>
          <div className="card">
            <h3>Room to grow</h3>
            {assessment.blindSpots.map((s) => (
              <p className="small" key={s} style={{ margin: 0 }}>
                {label(s)}
              </p>
            ))}
          </div>
        </div>
        <p className="small muted">
          Your plan leans on {label(assessment.focus).toLowerCase()} and gives your weaker areas a small daily push.
        </p>
        <button className="btn block" onClick={() => setStep("plan")}>
          See my plan
        </button>
        <button
          className="btn ghost block"
          onClick={() => {
            setAnswers({});
            setI(0);
            saveDraft({ answers: {} });
            setStep("quiz");
          }}
        >
          Retake the quiz
        </button>
      </main>
    );
  }

  return (
    <main className="wrap stack">
      <span className="pill">Your 66-day plan</span>
      <h1>Your daily quests</h1>
      <p className="muted small">Up to 5 quests. Tap one to change its target, days, reminder time or difficulty.</p>
      <QuestBuilder
        quests={quests}
        onChange={(qs) => {
          setQuests(qs);
          saveDraft({ answers, assessment: assess(answers), quests: qs });
        }}
      />
      <button className="btn block" disabled={quests.length === 0} onClick={() => router.push("/signup")}>
        Save my plan and start
      </button>
      <p className="small muted center">Day 1 starts today. You&apos;ll create an account on the next step to save it.</p>
    </main>
  );
}
