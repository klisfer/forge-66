import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { sendPush } from "@/lib/push";

// Called every minute by Supabase Cron (pg_cron + pg_net). The database picks what's due and logs it.
export async function POST(request: NextRequest) {
  // The secret lives in Supabase Vault; due_reminders() checks it. CRON_SECRET is an optional extra check here.
  const secret = request.headers.get("x-cron-secret");
  if (!secret || (process.env.CRON_SECRET && secret !== process.env.CRON_SECRET)) {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
  const { data, error } = await supabase.rpc("due_reminders", { p_secret: secret });
  if (error) {
    if (error.message.includes("forbidden")) return NextResponse.json({ error: "forbidden" }, { status: 403 });
    console.error("due_reminders failed", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  const rows = (data ?? []) as { title: string; body: string; tag: string; subs: { endpoint: string; p256dh: string; auth: string }[] }[];
  let sent = 0;
  let gone = 0;
  for (const r of rows) {
    for (const s of r.subs ?? []) {
      const res = await sendPush(s, { title: r.title, body: r.body, tag: r.tag, url: "/today" });
      if (res === "sent") sent++;
      if (res === "gone") {
        gone++;
        await supabase.rpc("remove_push_subscription", { p_secret: secret, p_endpoint: s.endpoint });
      }
    }
  }
  return NextResponse.json({ due: rows.length, sent, gone });
}
