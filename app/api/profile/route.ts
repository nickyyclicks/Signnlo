import { requireAccount, json, fail } from "@/lib/api";
import { db } from "@/lib/db";

export async function PATCH(req: Request) {
  const a = await requireAccount({ paid: false });
  if (a instanceof Response) return a;
  const b = (await req.json().catch(() => ({}))) as { name?: string; ownGeminiKey?: string | null; logoUrl?: string | null };
  const patch: Record<string, unknown> = { id: a.user.id };
  if (typeof b.name === "string") patch.name = b.name.slice(0, 80);
  if (b.ownGeminiKey !== undefined) {
    if (!a.plan?.ownGeminiKey) return fail("Your own Gemini key is part of the Studio plan.");
    patch.own_gemini_key = b.ownGeminiKey ? b.ownGeminiKey.trim().slice(0, 100) : null;
  }
  if (b.logoUrl !== undefined) patch.logo_url = b.logoUrl && /^https:\/\//.test(b.logoUrl) ? b.logoUrl.slice(0, 300) : null;
  await db.upsertProfile(patch as { id: string });
  return json({ ok: true });
}
