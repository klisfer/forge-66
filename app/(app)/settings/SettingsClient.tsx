"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import PushSetup from "@/components/PushSetup";
import type { Profile } from "@/lib/data";

const ZONES = ["Asia/Kolkata", "Asia/Dubai", "Asia/Singapore", "Asia/Tokyo", "Europe/London", "Europe/Berlin", "America/New_York", "America/Chicago", "America/Los_Angeles", "Australia/Sydney", "UTC"];

export default function SettingsClient({ email, profile }: { email: string; profile: Profile }) {
  const router = useRouter();
  const [p, setP] = useState(profile);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");
  const zones = ZONES.includes(p.timezone) ? ZONES : [p.timezone, ...ZONES];

  async function save(patch: Partial<Profile>) {
    setErr("");
    setMsg("");
    const next = { ...p, ...patch };
    setP(next);
    const { error } = await createClient()
      .from("profiles")
      .update({
        display_name: next.display_name,
        timezone: next.timezone,
        hard_mode: next.hard_mode,
        evening_nudge: next.evening_nudge,
        evening_time: next.evening_time,
      })
      .eq("id", p.id);
    if (error) setErr(error.message);
    else {
      setMsg("Saved.");
      router.refresh();
    }
  }

  async function signOut() {
    await createClient().auth.signOut();
    router.replace("/");
    router.refresh();
  }

  async function deleteAccount() {
    if (!confirm("Delete your account and all your quests, XP and history? This can't be undone.")) return;
    const supabase = createClient();
    const { error } = await supabase.rpc("delete_my_account");
    if (error) return setErr(error.message);
    await supabase.auth.signOut();
    router.replace("/");
  }

  return (
    <main className="wrap stack">
      <h1>Settings</h1>

      <div className="card stack">
        <label className="field">
          <span>Name</span>
          <input className="input" defaultValue={p.display_name ?? ""} onBlur={(e) => e.target.value !== (p.display_name ?? "") && save({ display_name: e.target.value })} />
        </label>
        <label className="field">
          <span>Time zone (your day closes at midnight here)</span>
          <select className="input" value={p.timezone} onChange={(e) => save({ timezone: e.target.value })}>
            {zones.map((z) => <option key={z} value={z}>{z}</option>)}
          </select>
        </label>
        <p className="small muted" style={{ margin: 0 }}>Signed in as {email}</p>
      </div>

      <h2>Reminders</h2>
      <PushSetup compact />
      <div className="card">
        <div className="toggle">
          <span>Evening “close your day” nudge if quests are left</span>
          <input type="checkbox" checked={p.evening_nudge} onChange={(e) => save({ evening_nudge: e.target.checked })} />
        </div>
        <label className="field">
          <span>Evening nudge time</span>
          <input className="input" type="time" value={p.evening_time.slice(0, 5)} onChange={(e) => save({ evening_time: e.target.value })} />
        </label>
        <p className="small muted" style={{ marginTop: 10 }}>Each quest&apos;s own reminder time is set on the quest.</p>
      </div>

      <h2>Challenge</h2>
      <div className="card">
        <div className="toggle">
          <span>
            <b>Hard mode</b>
            <br />
            <span className="small muted">Each missed quest costs 15 XP, and streak freezes are off.</span>
          </span>
          <input type="checkbox" checked={p.hard_mode} onChange={(e) => save({ hard_mode: e.target.checked })} />
        </div>
      </div>

      <h2>Plan</h2>
      <div className="card small muted">Free plan: one 66-day program, up to 5 quests. Pro is coming later.</div>

      <h2>Your data</h2>
      <div className="card stack">
        <a className="btn ghost block" href="/api/export">Export my data (JSON)</a>
        <button className="btn ghost block" onClick={signOut}>Log out</button>
        <button className="btn danger block" onClick={deleteAccount}>Delete my account</button>
      </div>
      {msg && <p className="ok">{msg}</p>}
      {err && <p className="error">{err}</p>}
    </main>
  );
}
