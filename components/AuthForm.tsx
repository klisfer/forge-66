"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function AuthForm({ mode }: { mode: "signup" | "login" }) {
  const router = useRouter();
  const params = useSearchParams();
  const next = mode === "signup" ? "/welcome" : params.get("next") || "/today";
  const [name, setName] = useState("");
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
      if (mode === "signup") {
        if (password.length < 8) throw new Error("Use at least 8 characters for your password.");
        const { data, error } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { display_name: name }, emailRedirectTo: redirectTo() },
        });
        if (error) throw error;
        if (data.session) router.replace(next);
        else setSent(`We sent a link to ${email}. Open it on this device to finish signing up.`);
      } else {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
        router.replace(next);
        router.refresh();
      }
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
    const { error } = await createClient().auth.signInWithOtp({ email, options: { emailRedirectTo: redirectTo(), shouldCreateUser: mode === "signup" } });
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
      {mode === "signup" && (
        <label className="field">
          <span>Your first name</span>
          <input className="input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" />
        </label>
      )}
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
          minLength={mode === "signup" ? 8 : undefined}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete={mode === "signup" ? "new-password" : "current-password"}
        />
      </label>
      {err && <p className="error">{err}</p>}
      <button className="btn block" disabled={busy}>
        {busy ? "One moment…" : mode === "signup" ? "Create account and start" : "Log in"}
      </button>
      <button type="button" className="btn ghost block" disabled={busy} onClick={magicLink}>
        Email me a sign-in link instead
      </button>
      <p className="center small muted">
        {mode === "signup" ? (
          <>Already have an account? <Link href="/login">Log in</Link></>
        ) : (
          <>New here? <Link href="/start">Start your 66 days</Link></>
        )}
      </p>
    </form>
  );
}
