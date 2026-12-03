import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export default async function Landing() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) redirect("/today");

  return (
    <main className="wrap">
      <section className="hero stack">
        <span className="pill">66 days · free</span>
        <h1>
          Reset your life in <span className="ember-text">66 days</span>, one quest at a time.
        </h1>
        <p className="muted">
          Pick what you want to change. Forge 66 turns it into a few small daily quests, rewards every check with XP,
          and keeps your streak alive even on the hard days.
        </p>
        <Link className="btn block" href="/start">
          Start your 66 days
        </Link>
        <p className="center small muted">
          Already started? <Link href="/login">Log in</Link>
        </p>
      </section>

      <section className="stack" style={{ marginTop: 28 }}>
        <h2>How it works</h2>
        {[
          ["1", "Answer 11 quick questions", "No account needed. See your starting strengths before you sign up."],
          ["2", "Get a plan of 3 to 5 quests", "Small, specific and timed. Change anything you like."],
          ["3", "Check in every day", "Earn XP, level up five attributes and grow your streak."],
          ["4", "Miss a day? Recover", "Use a streak freeze, shrink the quest, or start that habit fresh. No guilt trips."],
        ].map(([n, t, d]) => (
          <div className="card row" key={n} style={{ alignItems: "flex-start" }}>
            <b className="ember-text" style={{ fontSize: 24, width: 28 }}>
              {n}
            </b>
            <div>
              <h3>{t}</h3>
              <p className="muted small" style={{ margin: 0 }}>
                {d}
              </p>
            </div>
          </div>
        ))}
      </section>

      <section className="card stack" style={{ marginTop: 28 }}>
        <h2>Why 66 days?</h2>
        <p className="muted small">
          A 2009 study at University College London found new habits took 66 days on average to become automatic, and
          that missing a single day didn&apos;t set people back. So Forge 66 is built to forgive a slip and keep you going.
        </p>
      </section>

      <section className="card stack" style={{ marginTop: 16 }}>
        <h2>Free means free</h2>
        <p className="muted small">
          The whole 66-day loop is free: one program, up to 5 quests, XP, streaks, freezes, reminders and progress.
        </p>
      </section>
    </main>
  );
}
