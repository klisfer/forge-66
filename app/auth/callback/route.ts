import { NextResponse, type NextRequest } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const nextParam = url.searchParams.get("next") ?? "/today";
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/today";
  const supabase = await createClient();

  let error: string | null = null;
  if (code) {
    const { error: e } = await supabase.auth.exchangeCodeForSession(code);
    error = e?.message ?? null;
  } else if (tokenHash && type) {
    const { error: e } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type });
    error = e?.message ?? null;
  } else {
    error = "That link is missing its code.";
  }
  if (error) return NextResponse.redirect(new URL(`/login?error=${encodeURIComponent(error)}`, url.origin));
  return NextResponse.redirect(new URL(next, url.origin));
}
