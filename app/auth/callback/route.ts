// Supabase sends people here from the sign-up email.
import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/auth";
import { config } from "@/lib/config";

export async function GET(req: Request) {
  const code = new URL(req.url).searchParams.get("code");
  if (code) await (await supabaseServer()).auth.exchangeCodeForSession(code);
  return NextResponse.redirect(`${config.appUrl}/app/playbook`);
}
