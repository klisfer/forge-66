"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { clearDraft, loadDraft } from "@/lib/draft";
import PushSetup from "@/components/PushSetup";

export default function Welcome() {
  const router = useRouter();
  const [state, setState] = useState<"saving" | "ready" | "error">("saving");
  const [err, setErr] = useState("");

  useEffect(() => {
    (async () => {
      const supabase = createClient();
      const { data: prog } = await supabase.from("programs").select("id").eq("status", "active").maybeSingle();
      if (prog) return setState("ready");
      const d = loadDraft();
      if (!d?.quests?.length || !d.assessment) {
        router.replace("/start");
        return;
      }
      const { error } = await supabase.rpc("start_program", {
        p: {
          timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
          class: d.assessment.className,
          answers: d.answers,
          attributes: d.assessment.attributes,
          strengths: d.assessment.strengths,
          blind_spots: d.assessment.blindSpots,
          quests: d.quests,
        },
      });
      if (error) {
        setErr(error.message);
        setState("error");
      } else {
        clearDraft();
        setState("ready");
      }
    })();
  }, [router]);

  if (state === "saving") return <main className="wrap center muted" style={{ paddingTop: 80 }}>Forging your plan…</main>;
  if (state === "error")
    return (
      <main className="wrap stack">
        <h2>We couldn&apos;t save your plan</h2>
        <p className="error">{err}</p>
        <button className="btn" onClick={() => location.reload()}>Try again</button>
      </main>
    );

  return (
    <main className="wrap stack">
      <span className="pill">Day 1 starts now</span>
      <h1>Let&apos;s make sure you don&apos;t forget</h1>
      <p className="muted">Reminders are what keep a 66-day streak alive. Two quick steps:</p>
      <PushSetup />
      <button className="btn block" onClick={() => router.replace("/today")}>
        Go to today&apos;s quests
      </button>
    </main>
  );
}
