// POST /api/auth/signup — US businesses, 18 or older. Sign-ups from the EEA, Switzerland and the UK are blocked.
import { json, fail, blockedRegion } from "@/lib/api";
import { supabaseServer } from "@/lib/auth";
import { hasSupabase, config } from "@/lib/config";
import { db } from "@/lib/db";
import { emptyPlaybook } from "@/lib/playbook";
import { normalizeWebsite } from "@/lib/net";

export async function POST(req: Request) {
  if (blockedRegion(req)) return fail("Signnlo is for US businesses only, so we can't open accounts from Europe or the UK.", 403);
  const b = (await req.json().catch(() => ({}))) as { email?: string; password?: string; name?: string; website?: string; country?: string; adult?: boolean };
  if (b.country !== "US") return fail("Signnlo is for US businesses only.");
  if (!b.adult) return fail("Please confirm you are 18 or older.");
  if (!hasSupabase()) return json({ next: "/app/playbook" });
  const email = (b.email ?? "").trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(email)) return fail("Type a valid email address.");
  if ((b.password ?? "").length < 8) return fail("Use a password of at least 8 characters.");
  const sb = await supabaseServer();
  const { data, error } = await sb.auth.signUp({ email, password: b.password!, options: { emailRedirectTo: `${config.appUrl}/auth/callback` } });
  if (error || !data.user) return fail(error?.message ?? "We couldn't create your account.");
  await db.upsertProfile({ id: data.user.id, email, name: (b.name ?? "").slice(0, 80), confirmed_18: true });
  const website = normalizeWebsite(b.website);
  if (website) await db.savePlaybook(data.user.id, emptyPlaybook(website));
  return json({ next: data.session ? "/app/playbook" : null, confirm: !data.session });
}
