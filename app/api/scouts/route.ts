// A saved scout is just the search wording. It runs only when the customer clicks it.
import { requireAccount, json, fail } from "@/lib/api";
import { db } from "@/lib/db";
import { parseBrief, scoutNameFrom } from "@/lib/brief";

export async function GET() {
  const a = await requireAccount();
  if (a instanceof Response) return a;
  return json({ scouts: await db.listScouts(a.user.id) });
}

export async function POST(req: Request) {
  const a = await requireAccount();
  if (a instanceof Response) return a;
  const b = (await req.json().catch(() => ({}))) as { brief?: string; name?: string; ranAt?: string; count?: number };
  const brief = (b.brief ?? "").trim().slice(0, 500);
  if (!brief) return fail("Describe the clients you want first.");
  if (a.plan && (await db.listScouts(a.user.id)).length >= a.plan.scouts) return fail(`Your plan keeps ${a.plan.scouts} saved scouts. Remove one first.`, 429);
  const scout = await db.createScout(a.user.id, { brief, name: (b.name?.trim() || scoutNameFrom(brief, parseBrief(brief))).slice(0, 60) });
  if (b.ranAt && !Number.isNaN(Date.parse(b.ranAt))) await db.updateScout(a.user.id, scout.id, { last_run_at: new Date(b.ranAt).toISOString(), last_count: typeof b.count === "number" ? b.count : null });
  return json({ scout });
}
