// POST /api/billing/cancel — stops future payments. Access stays until the end of the paid period.
import { requireAccount, json, fail } from "@/lib/api";
import { db } from "@/lib/db";
import { cancelSubscription } from "@/lib/mollie";

export async function POST() {
  const a = await requireAccount({ paid: false });
  if (a instanceof Response) return a;
  const p = a.profile;
  try {
    if (p.mollie_customer_id && p.mollie_subscription_id) await cancelSubscription(p.mollie_customer_id, p.mollie_subscription_id);
    await db.upsertProfile({ id: p.id, status: "canceled", mollie_subscription_id: null });
    return json({ ok: true, until: p.paid_until });
  } catch {
    return fail("We couldn't cancel right now. Please try again, or email us.", 502);
  }
}
