import { Suspense } from "react";
import AuthForm from "@/components/AuthForm";

export default function SignUp() {
  return (
    <main className="wrap stack">
      <span className="pill">Last step</span>
      <h1>Save your plan</h1>
      <p className="muted">Create an account so your quests, XP and streak follow you on any device.</p>
      <Suspense>
        <AuthForm mode="signup" />
      </Suspense>
    </main>
  );
}
