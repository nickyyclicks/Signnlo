// Thumbs up or down teaches the Playbook what you like: saved as preferences, not company data.
import { requireAccount, json } from "@/lib/api";
import { db } from "@/lib/db";
import { emptyPlaybook } from "@/lib/playbook";

export async function POST(req: Request) {
  const a = await requireAccount();
  if (a instanceof Response) return a;
  const b = (await req.json().catch(() => ({}))) as { type?: string; signals?: string[]; up?: boolean };
  const pb = (await db.getPlaybook(a.user.id)) ?? emptyPlaybook();
  const prefs = [b.type, ...(b.signals ?? [])].filter((x): x is string => typeof x === "string" && x.length < 60);
  const add = (list: string[]) => [...new Set([...prefs, ...list])].slice(0, 30);
  if (b.up) { pb.likes = add(pb.likes); pb.dislikes = pb.dislikes.filter((d) => !prefs.includes(d)); }
  else if (b.type) { pb.dislikes = [...new Set([b.type, ...pb.dislikes])].slice(0, 30); pb.likes = pb.likes.filter((l) => l !== b.type); }
  await db.savePlaybook(a.user.id, pb);
  return json({ ok: true });
}
