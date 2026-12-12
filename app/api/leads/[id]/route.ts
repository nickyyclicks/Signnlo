import { requireAccount, json, fail } from "@/lib/api";
import { db } from "@/lib/db";
import type { LeadStatus } from "@/lib/types";

const STATUSES: LeadStatus[] = ["saved", "contacted", "meeting", "won", "lost"];

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const a = await requireAccount();
  if (a instanceof Response) return a;
  const { id } = await ctx.params;
  const b = (await req.json().catch(() => ({}))) as { status?: LeadStatus; notes?: string; value?: number | null };
  const lead = await db.getLead(a.user.id, id);
  if (!lead) return fail("Lead not found.", 404);
  const patch: { status?: LeadStatus; notes?: string; value?: number | null } = {};
  if (b.status && STATUSES.includes(b.status)) patch.status = b.status;
  if (typeof b.notes === "string") patch.notes = b.notes.slice(0, 4000);
  if (b.value === null || (typeof b.value === "number" && b.value >= 0)) patch.value = b.value;
  await db.updateLead(a.user.id, id, patch);
  return json({ ok: true });
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const a = await requireAccount();
  if (a instanceof Response) return a;
  const { id } = await ctx.params;
  await db.deleteLead(a.user.id, id);
  return json({ ok: true });
}
