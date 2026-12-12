"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client";

interface Result {
  url: string; https: boolean; title: string | null; titleIsGeneric: boolean; mobileLayout: boolean; booking: string | null; ordering: string | null; pdfMenu: boolean;
  speed: { seconds: number | null; score: number | null; report: string } | null; notes: { title: string; text: string }[]; checkedAt: string;
}

export function FreeCheckForm({ initial = "" }: { initial?: string }) {
  const router = useRouter();
  const [url, setUrl] = useState(initial);
  return (
    <form className="row" style={{ justifyContent: "center", marginTop: "var(--space-4)" }} onSubmit={(e) => { e.preventDefault(); if (url.trim()) router.push(`/check?url=${encodeURIComponent(url.trim())}`); }}>
      <label className="sr-only" htmlFor="fc">Website address</label>
      <input id="fc" className="sg-input" style={{ maxWidth: 320 }} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="larkspurbakery.com" inputMode="url" />
      <button className="sg-btn sg-btn--primary" type="submit">Check this website</button>
    </form>
  );
}

export function FreeCheck({ url: start }: { url: string }) {
  const [url, setUrl] = useState(start);
  const [busy, setBusy] = useState(false);
  const [r, setR] = useState<Result | null>(null);
  const [error, setError] = useState("");
  const once = useRef(false);
  useEffect(() => { if (start && !once.current) { once.current = true; void run(); } }); // eslint-disable-line react-hooks/exhaustive-deps
  async function run(e?: React.FormEvent) {
    e?.preventDefault();
    if (!url.trim()) return;
    setBusy(true); setError(""); setR(null);
    try { setR(await api<Result>("/api/public-check", { body: { url } })); } catch (err) { setError((err as Error).message); } finally { setBusy(false); }
  }
  const Line = ({ ok, children }: { ok: boolean; children: React.ReactNode }) => <li className="row" style={{ flexWrap: "nowrap" }}><span className={`sg-status sg-status--${ok ? "won" : "contacted"}`}>{ok ? "Good" : "Fix"}</span><span>{children}</span></li>;
  return (
    <div className="stack">
      <form className="row" onSubmit={run}>
        <label className="sr-only" htmlFor="u">Website address</label>
        <input id="u" className="sg-input" style={{ flex: "1 1 260px" }} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="larkspurbakery.com" inputMode="url" />
        <button className="sg-btn sg-btn--primary" type="submit" disabled={busy}>{busy ? "Checking, about 30 seconds…" : "Check this website"}</button>
      </form>
      {error && <p className="notice notice--error" role="alert">{error}</p>}
      {r && (
        <div className="stack">
          <div className="sg-stats">
            <div className="sg-stat"><p className="sg-stat__label">Load time on a phone</p><p className="sg-stat__value">{r.speed?.seconds != null ? `${r.speed.seconds} s` : "n/a"}</p><p className="sg-stat__delta" style={{ color: r.speed?.seconds && r.speed.seconds > 3 ? "var(--error)" : undefined }}>{r.speed?.seconds != null ? (r.speed.seconds > 3 ? "Slower than the 3 s most people wait" : "Fast enough") : "PageSpeed didn't answer"}</p></div>
            <div className="sg-stat"><p className="sg-stat__label">PageSpeed score, mobile</p><p className="sg-stat__value">{r.speed?.score ?? "n/a"}</p>{r.speed && <p className="sg-stat__delta"><a className="sg-link" href={r.speed.report} target="_blank" rel="noreferrer">Full report</a></p>}</div>
          </div>
          <div className="card">
            <ul className="stack-s" style={{ listStyle: "none", margin: 0, padding: 0 }}>
              <Line ok={!r.titleIsGeneric}>{r.titleIsGeneric ? `Page title is ${r.title ? `just "${r.title}"` : "missing"}` : `Page title: "${r.title}"`}</Line>
              <Line ok={r.mobileLayout}>{r.mobileLayout ? "Set up for phones" : "No mobile layout"}</Line>
              <Line ok={r.https}>{r.https ? "Secure (HTTPS)" : "Not secure: no HTTPS"}</Line>
              <Line ok={Boolean(r.booking || r.ordering)}>{r.booking || r.ordering ? "Online booking or ordering found" : "No online booking or ordering on the homepage"}</Line>
              {r.pdfMenu && <Line ok={false}>Menu or prices are a PDF</Line>}
            </ul>
          </div>
          {r.notes.length > 0 && (
            <section className="card stack-s">
              <h2 className="sg-heading">{r.notes.length} quick fixes</h2>
              {r.notes.map((n, i) => <div key={n.title} className="sg-note"><span className="sg-note__num">{i + 1}</span><div><p className="sg-note__title">{n.title}</p><p className="sg-note__text">{n.text}</p></div></div>)}
            </section>
          )}
          <div className="card stack-s" style={{ background: "var(--broadcast-tint)", borderColor: "var(--broadcast-tint)" }}>
            <p className="sg-title">Find 20 businesses like this near you for $7 a month.</p>
            <p className="sg-body-s sg-soft">Signnlo checks them live and tells you who needs help now, and why.</p>
            <Link className="sg-btn sg-btn--primary sg-btn--small" href="/signup" style={{ justifySelf: "start" }}>Start for $7 a month</Link>
          </div>
          <p className="hint-line">Checked {new Date(r.checkedAt).toLocaleString("en-US")}. Speed measured with Google PageSpeed Insights. Signnlo visited only the homepage and followed its robots.txt.</p>
        </div>
      )}
    </div>
  );
}
