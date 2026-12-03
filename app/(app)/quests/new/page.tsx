"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import QuestForm, { EMPTY_QUEST } from "@/components/QuestForm";
import { createClient } from "@/lib/supabase/client";

export default function NewQuest() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  return (
    <main className="wrap stack">
      <h1>New quest</h1>
      <QuestForm
        initial={EMPTY_QUEST}
        submitLabel="Add quest"
        busy={busy}
        onCancel={() => router.back()}
        onSubmit={async (q) => {
          setBusy(true);
          const { error } = await createClient().rpc("save_quest", { p: q });
          setBusy(false);
          if (error) return setErr(error.message);
          router.replace("/today");
          router.refresh();
        }}
      />
      {err && <p className="error">{err}</p>}
    </main>
  );
}
