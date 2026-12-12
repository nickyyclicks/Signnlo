"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { planList, type Interval, type PlanId } from "@/lib/plans";
import { US_STATES } from "@/lib/states";
import { api } from "@/lib/client";

export function Plans({ current, status, paidUntil, justPaid, state: s0, zip: z0 }: { current: PlanId | null; status: string; paidUntil: string | null; justPaid: boolean; state: string | null; zip: string | null }) {
  const router = useRouter();
  const [interval, setInterval] = useState<Interval>("month");
  const [plan, setPlan] = useState<PlanId>(current ?? "pro");
  const [state, setState] = useState(s0 ?? "CO");
  const [zip, setZip] = useState(z0 ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function pay() {
    setBusy(true); setError("");
    try {
      const r = await api<{ url: string }>("/api/billing/checkout", { body: { plan, interval, state, zip, country: "US" } });
      if (r.url.startsWith("/")) { router.push(r.url); router.refresh(); } else window.location.href = r.url;
    } catch (e) { setError((e as Error).message); setBusy(false); }
  }
  async function cancel() {
    if (!confirm("Stop your plan? You keep access until the end of the period you paid for.")) return;
    try { await api("/api/billing/cancel", { body: {} }); router.refresh(); } catch (e) { setError((e as Error).message); }
  }

  return (
    <div className="stack" style={{ maxWidth: 1000 }}>
      <h1 className="sg-display-m">Pick a plan</h1>
      {justPaid && <p className="notice notice--ok" role="status">Payment received. Your plan turns on within a minute; refresh this page if it hasn&apos;t yet.</p>}
      {current && status === "canceled" && paidUntil && <p className="notice">Your plan is stopped. You can keep searching until {new Date(paidUntil).toLocaleDateString("en-US", { month: "long", day: "numeric" })}.</p>}
      <div className="sg-seg" role="group" aria-label="Billing period" style={{ justifySelf: "start" }}>
        <button type="button" aria-pressed={interval === "month"} onClick={() => setInterval("month")}>Monthly</button>
        <button type="button" aria-pressed={interval === "year"} onClick={() => setInterval("year")}>Yearly, 2 months free</button>
      </div>
      <div className="cols-3" role="radiogroup" aria-label="Plan">
        {planList.map((p) => (
          <button key={p.id} type="button" role="radio" className="sg-plan" aria-checked={plan === p.id} onClick={() => setPlan(p.id)}>
            <span className="sg-plan__head">
              <span><span className="sg-plan__name">{p.name}</span>{p.id === "pro" && <><br /><span className="sg-badge sg-badge--bid" style={{ marginTop: 6 }}>Most picked</span></>}{current === p.id && <><br /><span className="sg-badge sg-badge--won" style={{ marginTop: 6 }}>Your plan</span></>}</span>
              <span><span className="sg-plan__price">${interval === "year" ? p.yearly : p.monthly}</span> <span className="sg-plan__per">a {interval}</span></span>
            </span>
            <ul className="sg-plan__list">{p.features.map((f) => <li key={f}>{f}</li>)}</ul>
          </button>
        ))}
      </div>
      <div className="card stack-s" style={{ maxWidth: 520 }}>
        <p className="sg-title">US billing address</p>
        <div className="row" style={{ flexWrap: "nowrap" }}>
          <div className="sg-field" style={{ flex: 1 }}>
            <label className="sg-field__label" htmlFor="state">State</label>
            <select id="state" className="sg-input" value={state} onChange={(e) => setState(e.target.value)}>{US_STATES.map((s) => <option key={s}>{s}</option>)}</select>
          </div>
          <div className="sg-field" style={{ flex: 1 }}>
            <label className="sg-field__label" htmlFor="zip">ZIP code</label>
            <input id="zip" className="sg-input" inputMode="numeric" autoComplete="postal-code" value={zip} onChange={(e) => setZip(e.target.value)} placeholder="80202" maxLength={10} />
          </div>
        </div>
        <button type="button" className="sg-btn sg-btn--primary sg-btn--block" onClick={pay} disabled={busy}>{busy ? "Opening payment…" : current === plan ? "Pay again for this plan" : "Continue to payment"}</button>
        {error && <p className="notice notice--error" role="alert">{error}</p>}
        <p className="hint-line" style={{ textAlign: "center" }}>Paid securely by card through Mollie, in US dollars. Cancel anytime. For US businesses only. No free plan and no trial.</p>
      </div>
      {current && status !== "canceled" && <button type="button" className="sg-btn sg-btn--ghost" style={{ justifySelf: "start" }} onClick={cancel}>Stop my plan</button>}
    </div>
  );
}
