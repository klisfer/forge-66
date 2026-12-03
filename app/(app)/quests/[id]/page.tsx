import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import EditQuest from "./EditQuest";

export default async function QuestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createClient();
  const { data: q } = await supabase.from("quests").select("*").eq("id", id).maybeSingle();
  if (!q || q.archived_at) notFound();
  return (
    <main className="wrap stack">
      <h1>Edit quest</h1>
      <EditQuest
        id={q.id}
        initial={{
          title: q.title,
          attribute: q.attribute,
          target_value: Number(q.target_value),
          unit: q.unit,
          days_of_week: q.days_of_week,
          remind_at: q.remind_at ? q.remind_at.slice(0, 5) : "",
          difficulty: q.difficulty,
        }}
      />
    </main>
  );
}
