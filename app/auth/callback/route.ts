// Supabase sends people here from the sign-up email.
import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/auth";
import { config } from "@/lib/config";

export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get("code");
  let signedIn = false;
  if (code) {
    try {
      const { error } = await (await supabaseServer()).auth.exchangeCodeForSession(code);
      signedIn = !error;
    } catch { /* fall through to the sign-in page */ }
  }
  // If the link was opened on another device or browser, the email is still confirmed: ask them to sign in.
  return NextResponse.redirect(`${config.appUrl}${signedIn ? "/app/playbook" : "/signin?confirmed=1"}`);
}
