"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { X } from "lucide-react";
import { api } from "@/lib/client";

export function Settings({ name: n0, email, logoUrl, hasOwnKey, studio, dnc, demo }: { name: string; email: string; logoUrl: string | null; hasOwnKey: boolean; studio: boolean; dnc: string[]; demo: boolean }) {
  const router = useRouter();
  const [name, setName] = useState(n0);
  const [logo, setLogo] = useState(logoUrl ?? "");
  const [key, setKey] = useState("");
  const [block, setBlock] = useState("");
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  const run = async (fn: () => Promise<unknown>, ok: string) => {
    setErr(""); setMsg("");
    try { await fn(); setMsg(ok); router.refresh(); } catch (e) { setErr((e as Error).message); }
  };

  return (
    <>
      <section className="card stack-s">
        <h2 className="sg-title">Your details</h2>
        <div className="sg-field"><label className="sg-field__label" htmlFor="nm">Your name</label><input id="nm" className="sg-input" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" /><p className="sg-field__hint">Signed in as {email}{demo && " (demo mode)"}.</p></div>
        <div className="sg-field"><label className="sg-field__label" htmlFor="logo">Logo for your website checks</label><input id="logo" className="sg-input" value={logo} onChange={(e) => setLogo(e.target.value)} placeholder="https://youragency.com/logo.png" inputMode="url" /><p className="sg-field__hint">A link to your logo image, starting with https. Prospects see your brand, not ours.</p></div>
        <button type="button" className="sg-btn sg-btn--primary sg-btn--small" style={{ justifySelf: "start" }} onClick={() => run(() => api("/api/profile", { method: "PATCH", body: { name, logoUrl: logo || null } }), "Saved.")}>Save details</button>
      </section>

      {studio && (
        <section className="card stack-s">
          <h2 className="sg-title">Your own Gemini key</h2>
          <p className="sg-body-s sg-soft">Paste your own free key from Google AI Studio. Your searches then use your quota, so you get more of them each day. {hasOwnKey && "A key is saved."}</p>
          <div className="sg-field"><label className="sg-field__label" htmlFor="gk">Gemini API key</label><input id="gk" className="sg-input" type="password" value={key} onChange={(e) => setKey(e.target.value)} autoComplete="off" placeholder={hasOwnKey ? "Saved; paste a new one to replace it" : "AIza…"} /></div>
          <div className="row">
            <button type="button" className="sg-btn sg-btn--primary sg-btn--small" disabled={!key} onClick={() => run(() => api("/api/profile", { method: "PATCH", body: { ownGeminiKey: key } }), "Key saved.").then(() => setKey(""))}>Save key</button>
            {hasOwnKey && <button type="button" className="sg-btn sg-btn--ghost sg-btn--small" onClick={() => run(() => api("/api/profile", { method: "PATCH", body: { ownGeminiKey: null } }), "Key removed.")}>Remove key</button>}
          </div>
        </section>
      )}

      <section className="card stack-s">
        <h2 className="sg-title">Do not contact</h2>
        <p className="sg-body-s sg-soft">Businesses that asked not to be contacted. They never show up in your searches again.</p>
        <form className="row" style={{ flexWrap: "nowrap" }} onSubmit={(e) => { e.preventDefault(); if (block.trim()) void run(() => api("/api/dnc", { body: /\.[a-z]{2,}/i.test(block) ? { website: block } : { name: block } }), "Added.").then(() => setBlock("")); }}>
          <label className="sr-only" htmlFor="dnc">Business name or website</label>
          <input id="dnc" className="sg-input" value={block} onChange={(e) => setBlock(e.target.value)} placeholder="Business name or website" />
          <button className="sg-btn sg-btn--secondary sg-btn--small" type="submit">Add</button>
        </form>
        {dnc.length > 0 && (
          <div className="sg-chips">
            {dnc.map((d) => <button key={d} type="button" className="sg-chip" aria-label={`Remove ${d}`} onClick={() => run(() => api(`/api/dnc?value=${encodeURIComponent(d)}`, { method: "DELETE" }), "Removed.")}>{d}<X aria-hidden="true" /></button>)}
          </div>
        )}
      </section>
      {msg && <p className="notice notice--ok" role="status">{msg}</p>}
      {err && <p className="notice notice--error" role="alert">{err}</p>}
    </>
  );
}
