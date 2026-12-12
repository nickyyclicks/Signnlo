// Do-not-contact list: businesses that asked not to be contacted never show again for your team.
import { requireAccount, json, fail } from "@/lib/api";
import { db } from "@/lib/db";

const norm = (s: string) => {
  const t = s.trim().toLowerCase();
  if (/^https?:\/\/|\.[a-z]{2,}$/.test(t)) { try { return new URL(t.startsWith("http") ? t : `http://${t}`).hostname.replace(/^www\./, ""); } catch { /* not a URL */ } }
  return t.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\b(llc|inc|co|company|the|ltd|pllc)\b/g, "").replace(/[^a-z0-9]/g, "");
};

export async function GET() {
  const a = await requireAccount();
  if (a instanceof Response) return a;
  return json({ list: await db.listDnc(a.user.id) });
}
export async function POST(req: Request) {
  const a = await requireAccount();
  if (a instanceof Response) return a;
  const b = (await req.json().catch(() => ({}))) as { name?: string; website?: string };
  const values = [b.name, b.website].filter((x): x is string => !!x?.trim()).map(norm).filter(Boolean);
  if (!values.length) return fail("Type a business name or website.");
  for (const v of values) await db.addDnc(a.user.id, v);
  return json({ ok: true });
}
export async function DELETE(req: Request) {
  const a = await requireAccount();
  if (a instanceof Response) return a;
  const v = new URL(req.url).searchParams.get("value");
  if (v) await db.removeDnc(a.user.id, v);
  return json({ ok: true });
}
