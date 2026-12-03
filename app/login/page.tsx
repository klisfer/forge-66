import { Suspense } from "react";
import AuthForm from "@/components/AuthForm";

export default function Login() {
  return (
    <main className="wrap stack">
      <h1>Welcome back</h1>
      <Suspense>
        <AuthForm mode="login" />
      </Suspense>
    </main>
  );
}
