"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { MY_QUESTS, MY_TIMEZONE } from "@/lib/plan";

// First run: create the 66-day program from the built-in plan, then go to Today.
export default function Welcome() {
  const router = useRouter();
  const [err, setErr] = useState("");

  useEffect(() => {
    (async () => {
      const { error } = await createClient().rpc("start_program", { p: { timezone: MY_TIMEZONE, quests: MY_QUESTS } });
      if (error) return setErr(error.message);
      router.replace("/today");
      router.refresh();
    })();
  }, [router]);

  if (err)
    return (
      <main className="wrap stack">
        <h2>Couldn&apos;t set up your quests</h2>
        <p className="error">{err}</p>
        <button className="btn" onClick={() => location.reload()}>Try again</button>
      </main>
    );
  return <main className="wrap center muted" style={{ paddingTop: 80 }}>Setting up your 66 days…</main>;
}
