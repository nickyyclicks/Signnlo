// POST /api/billing/checkout — starts the first card payment at Mollie, in US dollars.
import { requireAccount, json, fail, blockedRegion } from "@/lib/api";
import { db } from "@/lib/db";
import { createCustomer, createFirstPayment, US_STATES } from "@/lib/mollie";
import { PLANS, type Interval, type PlanId } from "@/lib/plans";
import { hasSupabase } from "@/lib/config";

export async function POST(req: Request) {
  const a = await requireAccount({ paid: false });
  if (a instanceof Response) return a;
  if (blockedRegion(req)) return fail("Signnlo is for US businesses only.", 403);
  const b = (await req.json().catch(() => ({}))) as { plan?: PlanId; interval?: Interval; state?: string; zip?: string; country?: string };
  if (!b.plan || !PLANS[b.plan]) return fail("Pick a plan.");
  const interval: Interval = b.interval === "year" ? "year" : "month";
  if ((b.country ?? "US") !== "US" || !b.state || !US_STATES.includes(b.state) || !/^\d{5}(-\d{4})?$/.test(b.zip ?? "")) return fail("Signnlo needs a US billing address: pick your state and type a 5-digit ZIP code.");
  if (!hasSupabase()) {
    await db.upsertProfile({ id: a.user.id, plan: b.plan, interval, status: "active" });
    return json({ url: "/app/plans?paid=1&demo=1" });
  }
  try {
    let customerId = a.profile.mollie_customer_id;
    if (!customerId) customerId = (await createCustomer(a.profile.name, a.user.email)).id;
    await db.upsertProfile({ id: a.user.id, mollie_customer_id: customerId, billing_state: b.state, billing_zip: b.zip, status: a.active ? a.profile.status : "pending" });
    const payment = await createFirstPayment({ customerId, userId: a.user.id, plan: b.plan, interval });
    return json({ url: payment._links.checkout?.href });
  } catch (err) {
    console.error("checkout failed", err);
    return fail("Payments aren't working right now. Please try again in a few minutes.", 502);
  }
}
