"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function AuthForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = params.get("next") || "/today";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(params.get("error") ?? "");
  const [sent, setSent] = useState("");

  const redirectTo = () => `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    setBusy(true);
    const supabase = createClient();
    try {
      const { error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      router.replace(next);
      router.refresh();
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setBusy(false);
    }
  }

  async function magicLink() {
    setErr("");
    if (!email) return setErr("Enter your email first.");
    setBusy(true);
    const { error } = await createClient().auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo(), shouldCreateUser: true } });
    setBusy(false);
    if (error) setErr(error.message);
    else setSent(`Check ${email} for a sign-in link. Open it on this device.`);
  }

  if (sent) {
    return (
      <div className="card stack center">
        <div className="big">✉️</div>
        <h2>Check your email</h2>
        <p className="muted">{sent}</p>
      </div>
    );
  }

  return (
    <form className="stack" onSubmit={submit}>
      <label className="field">
        <span>Email</span>
        <input className="input" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
      </label>
      <label className="field">
        <span>Password</span>
        <input
          className="input"
          type="password"
          required
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
        />
      </label>
      {err && <p className="error">{err}</p>}
      <button className="btn block" disabled={busy}>
        {busy ? "One moment…" : "Log in"}
      </button>
      <button type="button" className="btn ghost block" disabled={busy} onClick={magicLink}>
        Email me a sign-in link instead
      </button>
      <p className="center small muted">First time? Use the sign-in link, then set a password in Settings.</p>
    </form>
  );
}
