"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import QuestForm from "@/components/QuestForm";
import { createClient } from "@/lib/supabase/client";
import type { QuestDraft } from "@/lib/templates";

export default function EditQuest({ id, initial }: { id: string; initial: QuestDraft }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  async function save(p: Record<string, unknown>) {
    setBusy(true);
    const { error } = await createClient().rpc("save_quest", { p: { ...p, id } });
    setBusy(false);
    if (error) return setErr(error.message);
    router.replace("/today");
    router.refresh();
  }
  return (
    <>
      <QuestForm
        initial={initial}
        busy={busy}
        onCancel={() => router.back()}
        onSubmit={(q) => save({ ...q })}
        onArchive={() => {
          if (confirm("Archive this quest? Its history stays in your progress.")) save({ ...initial, archived: true });
        }}
      />
      {err && <p className="error">{err}</p>}
    </>
  );
}
