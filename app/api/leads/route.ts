// Saved leads: the only place a business is stored, and only because the customer saved it.
import { requireAccount, json, fail } from "@/lib/api";
import { db } from "@/lib/db";

export async function GET() {
  const a = await requireAccount();
  if (a instanceof Response) return a;
  return json({ leads: await db.listLeads(a.user.id) });
}

export async function POST(req: Request) {
  const a = await requireAccount();
  if (a instanceof Response) return a;
  const b = (await req.json().catch(() => ({}))) as { name?: string; website?: string; city?: string; type?: string; score?: number; why?: string; notes?: string };
  if (!b.name) return fail("Missing the business name.");
  if (a.plan?.leads != null && (await db.listLeads(a.user.id)).length >= a.plan.leads) return fail(`Your plan keeps ${a.plan.leads} saved leads. Remove one or switch to Pro.`, 429);
  const lead = await db.saveLead(a.user.id, {
    name: b.name.slice(0, 120), website: b.website?.slice(0, 300) ?? null, city: b.city?.slice(0, 60) ?? null, type: b.type?.slice(0, 60) ?? null,
    score: typeof b.score === "number" ? Math.round(b.score) : null, why: b.why?.slice(0, 300) ?? null, notes: b.notes?.slice(0, 4000),
  });
  return json({ lead });
}
