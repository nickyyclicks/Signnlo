import { json, fail } from "@/lib/api";
import { supabaseServer } from "@/lib/auth";
import { hasSupabase } from "@/lib/config";

export async function POST(req: Request) {
  if (!hasSupabase()) return json({ next: "/app" });
  const b = (await req.json().catch(() => ({}))) as { email?: string; password?: string };
  const sb = await supabaseServer();
  const { error } = await sb.auth.signInWithPassword({ email: (b.email ?? "").trim().toLowerCase(), password: b.password ?? "" });
  if (error) return fail("That email and password don't match. Try again or reset your password.", 401);
  return json({ next: "/app" });
}
