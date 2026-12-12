// POST /api/draft — one first message, written on demand. Nothing is sent.
import { requireAccount, json, fail } from "@/lib/api";
import { db } from "@/lib/db";
import { writeDraft, type Tone } from "@/lib/draft";
import { pacificDay } from "@/lib/time";
import type { Lead } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const a = await requireAccount();
  if (a instanceof Response) return a;
  const body = (await req.json().catch(() => ({}))) as { lead?: Lead; tone?: Tone; withCheck?: boolean };
  const lead = body.lead;
  if (!lead?.name || !Array.isArray(lead.facts)) return fail("Pick a lead first.");
  if (a.draftsLeft <= 0) return fail("You've used today's message drafts. They're back at midnight Pacific time.", 429);
  await db.addUsage(a.user.id, pacificDay(), "drafts");
  const pb = await db.getPlaybook(a.user.id);
  // Only public facts about the business go to Gemini; facts are trimmed to text.
  const safe = { name: String(lead.name).slice(0, 120), type: String(lead.type ?? "").slice(0, 60), city: String(lead.city ?? "").slice(0, 60), why: "", facts: lead.facts.slice(0, 10).map((f) => ({ ...f, text: String(f.text).slice(0, 200) })) };
  const draft = await writeDraft(safe, pb, body.tone === "formal" ? "formal" : "friendly", { ownKey: a.plan?.ownGeminiKey ? a.profile.own_gemini_key : null, withCheck: body.withCheck !== false });
  return json({ ...draft, draftsLeft: a.draftsLeft - 1 });
}
