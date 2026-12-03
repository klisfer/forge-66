"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const raw = atob((base64 + padding).replace(/-/g, "+").replace(/_/g, "/"));
  return Uint8Array.from([...raw].map((c) => c.charCodeAt(0)));
}

type Env = { ios: boolean; standalone: boolean; supported: boolean };

export default function PushSetup({ compact = false }: { compact?: boolean }) {
  const [env, setEnv] = useState<Env | null>(null);
  const [status, setStatus] = useState<"idle" | "on" | "denied" | "busy" | "error">("idle");
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const ua = navigator.userAgent;
    const ios = /iPhone|iPad|iPod/.test(ua) || (ua.includes("Mac") && "ontouchend" in document);
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as unknown as { standalone?: boolean }).standalone === true;
    const supported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
    setEnv({ ios, standalone, supported });
    if (supported && Notification.permission === "denied") setStatus("denied");
    if (supported) {
      navigator.serviceWorker.getRegistration("/").then(async (reg) => {
        const sub = await reg?.pushManager.getSubscription();
        if (sub && Notification.permission === "granted") setStatus("on");
      });
    }
  }, []);

  async function enable() {
    setStatus("busy");
    setMsg("");
    try {
      const reg = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
      await navigator.serviceWorker.ready;
      const perm = await Notification.requestPermission();
      if (perm !== "granted") {
        setStatus(perm === "denied" ? "denied" : "idle");
        return;
      }
      const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: urlBase64ToUint8Array(key) }));
      const json = sub.toJSON() as { endpoint: string; keys: { p256dh: string; auth: string } };
      const supabase = createClient();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Please log in again.");
      await supabase.from("push_subscriptions").delete().eq("endpoint", json.endpoint);
      const { error } = await supabase.from("push_subscriptions").insert({
        user_id: user.id,
        endpoint: json.endpoint,
        p256dh: json.keys.p256dh,
        auth: json.keys.auth,
        user_agent: navigator.userAgent.slice(0, 200),
      });
      if (error) throw error;
      setStatus("on");
    } catch (e) {
      setStatus("error");
      setMsg(e instanceof Error ? e.message : "Couldn't turn on reminders.");
    }
  }

  async function test() {
    setMsg("");
    const r = await fetch("/api/push/test", { method: "POST" });
    const j = await r.json().catch(() => ({}));
    setMsg(r.ok ? `Sent to ${j.sent} device${j.sent === 1 ? "" : "s"}.` : j.error ?? "Test failed.");
  }

  if (!env) return null;

  const needsHomeScreen = env.ios && !env.standalone;

  return (
    <div className="stack">
      {needsHomeScreen && (
        <div className="card stack">
          <h3>1. Add Forge 66 to your Home Screen</h3>
          <p className="small muted">On iPhone, reminders only work from the Home Screen app.</p>
          <ol className="small" style={{ paddingLeft: 18, margin: 0 }}>
            <li>Tap the Share button in Safari (the square with an arrow).</li>
            <li>Choose “Add to Home Screen”, then “Add”.</li>
            <li>Open Forge 66 from your Home Screen and come back to this step.</li>
          </ol>
        </div>
      )}
      <div className="card stack">
        {!compact && <h3>{needsHomeScreen ? "2. " : ""}Turn on reminders</h3>}
        <p className="small muted">
          One nudge at each quest&apos;s time, plus an evening check if anything&apos;s left. Never more than 4 a day.
        </p>
        {!env.supported ? (
          <p className="small muted">This browser can&apos;t show reminders{needsHomeScreen ? " until you open the app from your Home Screen" : ""}.</p>
        ) : status === "on" ? (
          <div className="row between">
            <span className="ok">Reminders are on for this device.</span>
            <button className="btn ghost sm" onClick={test}>Send a test</button>
          </div>
        ) : status === "denied" ? (
          <p className="small error">Notifications are blocked for this site. Allow them in your browser settings, then try again.</p>
        ) : (
          <button className="btn block" onClick={enable} disabled={status === "busy" || needsHomeScreen}>
            {status === "busy" ? "Turning on…" : "Turn on reminders"}
          </button>
        )}
        {msg && <p className="small muted">{msg}</p>}
      </div>
    </div>
  );
}
