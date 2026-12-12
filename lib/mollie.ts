// Mollie payments in US dollars. The first payment sets up the card; a subscription charges the next ones.
import { config } from "./config";
import { PLANS, priceFor, type Interval, type PlanId } from "./plans";

const API = "https://api.mollie.com/v2";

async function mollie<T>(path: string, init: RequestInit = {}): Promise<T> {
  if (!config.mollieKey) throw new Error("Payments are not set up yet (MOLLIE_API_KEY is empty).");
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { authorization: `Bearer ${config.mollieKey}`, "content-type": "application/json", ...(init.headers ?? {}) },
  });
  if (!res.ok) throw new Error(`Mollie answered ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.status === 204 ? (undefined as T) : ((await res.json()) as T);
}

const usd = (n: number) => ({ currency: "USD", value: n.toFixed(2) });

export interface MolliePayment {
  id: string; status: string; sequenceType: string; customerId?: string; subscriptionId?: string;
  metadata?: { userId?: string; plan?: PlanId; interval?: Interval } | null;
  _links: { checkout?: { href: string } };
}

export async function createCustomer(name: string, email: string) {
  return mollie<{ id: string }>("/customers", { method: "POST", body: JSON.stringify({ name: name || email, email }) });
}

export async function createFirstPayment(opts: { customerId: string; userId: string; plan: PlanId; interval: Interval }) {
  const p = PLANS[opts.plan];
  return mollie<MolliePayment>("/payments", {
    method: "POST",
    body: JSON.stringify({
      amount: usd(priceFor(opts.plan, opts.interval)),
      customerId: opts.customerId,
      sequenceType: "first",
      method: "creditcard",
      description: `Signnlo ${p.name}, ${opts.interval === "year" ? "yearly" : "monthly"}`,
      redirectUrl: `${config.appUrl}/app/plans?paid=1`,
      webhookUrl: `${config.appUrl}/api/billing/webhook`,
      metadata: { userId: opts.userId, plan: opts.plan, interval: opts.interval },
    }),
  });
}

export const getPayment = (id: string) => mollie<MolliePayment>(`/payments/${encodeURIComponent(id)}`);

export function nextDate(interval: Interval, from = new Date()) {
  const d = new Date(from);
  if (interval === "year") d.setUTCFullYear(d.getUTCFullYear() + 1); else d.setUTCMonth(d.getUTCMonth() + 1);
  return d;
}

export async function createSubscription(customerId: string, plan: PlanId, interval: Interval, userId: string) {
  return mollie<{ id: string }>(`/customers/${customerId}/subscriptions`, {
    method: "POST",
    body: JSON.stringify({
      amount: usd(priceFor(plan, interval)),
      interval: interval === "year" ? "12 months" : "1 month",
      startDate: nextDate(interval).toISOString().slice(0, 10),
      description: `Signnlo ${PLANS[plan].name} (${userId.slice(0, 8)})`,
      webhookUrl: `${config.appUrl}/api/billing/webhook`,
      metadata: { userId, plan, interval },
    }),
  });
}

export async function cancelSubscription(customerId: string, subscriptionId: string) {
  await mollie(`/customers/${customerId}/subscriptions/${subscriptionId}`, { method: "DELETE" });
}

// Sign-ups from the EEA, Switzerland and the UK are blocked (Gemini free-tier terms).
export const BLOCKED_COUNTRIES = new Set(["AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE", "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE", "IS", "LI", "NO", "CH", "GB", "UK"]);

export { US_STATES } from "./states";
