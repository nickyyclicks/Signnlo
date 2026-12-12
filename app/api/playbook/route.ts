// The agency's Playbook. Text here may be sent to Gemini's free tier, so keep it to public facts.
import { requireAccount, json } from "@/lib/api";
import { db } from "@/lib/db";
import { emptyPlaybook } from "@/lib/playbook";
import type { Playbook } from "@/lib/types";

export async function GET() {
  const a = await requireAccount({ paid: false });
  if (a instanceof Response) return a;
  return json({ playbook: (await db.getPlaybook(a.user.id)) ?? emptyPlaybook() });
}

const LISTS: (keyof Playbook)[] = ["services", "idealClients", "bestClients", "signals", "competitors", "proof", "answered"];
const TEXTS: (keyof Playbook)[] = ["website", "agencyName", "person", "city", "summary", "prices", "voiceNotes", "market"];

export async function PUT(req: Request) {
  const a = await requireAccount({ paid: false });
  if (a instanceof Response) return a;
  const b = (await req.json().catch(() => ({}))) as Partial<Playbook>;
  const pb = (await db.getPlaybook(a.user.id)) ?? emptyPlaybook();
  const out = pb as unknown as Record<string, unknown>;
  for (const k of TEXTS) if (typeof b[k] === "string") out[k] = (b[k] as string).slice(0, 600);
  for (const k of LISTS) if (Array.isArray(b[k])) out[k] = (b[k] as unknown[]).filter((x) => typeof x === "string").map((x) => (x as string).slice(0, 120)).slice(0, 40);
  if (b.voice === "friendly" || b.voice === "formal") pb.voice = b.voice;
  await db.savePlaybook(a.user.id, pb);
  if (pb.person && !a.profile.name) await db.upsertProfile({ id: a.user.id, name: pb.person });
  return json({ playbook: pb });
}
