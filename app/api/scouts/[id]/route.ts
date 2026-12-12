import { requireAccount, json, fail } from "@/lib/api";
import { db } from "@/lib/db";

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const a = await requireAccount();
  if (a instanceof Response) return a;
  const { id } = await ctx.params;
  const b = (await req.json().catch(() => ({}))) as { brief?: string; name?: string };
  if (!(await db.getScout(a.user.id, id))) return fail("Scout not found.", 404);
  await db.updateScout(a.user.id, id, { ...(b.brief ? { brief: b.brief.slice(0, 500) } : {}), ...(b.name ? { name: b.name.slice(0, 60) } : {}) });
  return json({ ok: true });
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const a = await requireAccount();
  if (a instanceof Response) return a;
  const { id } = await ctx.params;
  await db.deleteScout(a.user.id, id);
  return json({ ok: true });
}
