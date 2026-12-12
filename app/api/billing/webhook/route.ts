// POST /api/billing/webhook — Mollie tells us a payment changed. We always ask Mollie for the real status.
import { db } from "@/lib/db";
import { getPayment, createSubscription, nextDate } from "@/lib/mollie";
import type { Interval, PlanId } from "@/lib/plans";

export async function POST(req: Request) {
  const form = await req.formData().catch(() => null);
  const id = form?.get("id");
  if (typeof id !== "string" || !id.startsWith("tr_")) return new Response("ok");
  try {
    const p = await getPayment(id);
    const customer = p.customerId ? await db.findProfileByCustomer(p.customerId) : null;
    const userId = customer?.id ?? p.metadata?.userId;
    if (!userId) return new Response("ok");
    const profile = await db.getProfile(userId);
    if (!profile || (p.customerId && profile.mollie_customer_id !== p.customerId)) return new Response("ok");
    const plan = (p.metadata?.plan ?? profile.plan) as PlanId;
    const interval = (p.metadata?.interval ?? profile.interval ?? "month") as Interval;
    if (p.status === "paid") {
      const update: Parameters<typeof db.upsertProfile>[0] = { id: userId, plan, interval, status: "active", paid_until: nextDate(interval).toISOString() };
      if (p.sequenceType === "first" && p.customerId) {
        if (profile.mollie_subscription_id) { /* plan change: keep the existing subscription id; owner can adjust in Mollie */ }
        else update.mollie_subscription_id = (await createSubscription(p.customerId, plan, interval, userId)).id;
      }
      await db.upsertProfile(update);
    } else if (["failed", "expired", "canceled"].includes(p.status) && p.sequenceType === "recurring") {
      await db.upsertProfile({ id: userId, status: "past_due" });
    } else if (["failed", "expired", "canceled"].includes(p.status) && profile.status === "pending") {
      await db.upsertProfile({ id: userId, status: "none" });
    }
  } catch (err) {
    console.error("webhook failed", err);
    return new Response("retry", { status: 500 }); // Mollie tries again later
  }
  return new Response("ok");
}
