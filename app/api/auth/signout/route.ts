import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/auth";
import { hasSupabase, config } from "@/lib/config";

export async function POST() {
  if (hasSupabase()) await (await supabaseServer()).auth.signOut();
  return NextResponse.redirect(`${config.appUrl}/`, 303);
}
