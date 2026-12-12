"use client";
import { useState } from "react";
import { Copy, Send, Mail, ExternalLink, PenLine } from "lucide-react";
import type { Lead } from "@/lib/types";
import { api, hostOf, linkedInFor } from "@/lib/client";

type Tone = "friendly" | "formal";

// CAN-SPAM covers business email too: every draft reminds the sender to add an address and an opt-out line.
const FOOTER = "\n\n[Your name]\n[Your business postal address]\nIf you'd rather not hear from me, reply \"stop\" and I won't write again.";

export function DraftBox({ lead, compact = false }: { lead: Lead; compact?: boolean }) {
  const [tone, setTone] = useState<Tone>("friendly");
  const [drafts, setDrafts] = useState<Partial<Record<Tone, { subject: string; body: string }>>>({});
  const [busy, setBusy] = useState<"" | "draft" | "check">("");
  const [error, setError] = useState("");
  const [checkUrl, setCheckUrl] = useState("");
  const [copied, setCopied] = useState(false);
  const draft = drafts[tone];

  async function write(t: Tone = tone) {
    setBusy("draft"); setError("");
    try {
      const d = await api<{ subject: string; body: string }>("/api/draft", { body: { lead: { ...lead, screenshot: undefined }, tone: t, withCheck: Boolean(lead.website) } });
      setDrafts((x) => ({ ...x, [t]: d }));
      return d;
    } catch (e) { setError((e as Error).message); return null; } finally { setBusy(""); }
  }

  function mailto(d: { subject: string; body: string }, link?: string) {
    const body = d.body + (link ? `\n\n${link}` : "") + FOOTER;
    window.location.href = `mailto:${lead.email ?? ""}?subject=${encodeURIComponent(d.subject)}&body=${encodeURIComponent(body)}`;
  }

  async function sendCheck() {
    setError("");
    let link = checkUrl;
    if (!link) {
      setBusy("check");
      try { link = (await api<{ url: string }>("/api/checks", { body: { name: lead.name, website: lead.website } })).url; setCheckUrl(link); }
      catch (e) { setError((e as Error).message); setBusy(""); return; }
      setBusy("");
    }
    const d = draft ?? (await write());
    if (d) mailto(d, link);
  }

  async function copy() {
    if (!draft) return;
    await navigator.clipboard.writeText(draft.body + (checkUrl ? `\n\n${checkUrl}` : "") + FOOTER);
    setCopied(true); setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="stack-s">
      <div className="sg-section" style={{ alignItems: "center", margin: 0 }}>
        {compact ? <p className="sg-title">First message</p> : <h2 className="sg-heading">First message</h2>}
        <div className="sg-seg" role="group" aria-label="Tone">
          {(["friendly", "formal"] as Tone[]).map((t) => (
            <button key={t} type="button" aria-pressed={tone === t} onClick={() => { setTone(t); if (draft && !drafts[t]) void write(t); }}>{t === "friendly" ? "Friendly" : "Formal"}</button>
          ))}
        </div>
      </div>
      {draft ? (
        <>
          <p className="sg-message" style={{ whiteSpace: "pre-wrap" }}>{draft.body}</p>
          <p className="hint-line">Nothing is sent. Signnlo never sends messages for you. Before you send, add your business address and an opt-out line; the email draft includes both as placeholders.</p>
        </>
      ) : (
        <button type="button" className="sg-btn sg-btn--secondary sg-btn--block" onClick={() => write()} disabled={busy !== ""}>
          <PenLine aria-hidden="true" />{busy === "draft" ? "Writing…" : "Write a first message"}
        </button>
      )}
      {error && <p className="notice notice--error" role="alert">{error}</p>}
      {lead.website && (
        <>
          <button type="button" className="sg-btn sg-btn--ember sg-btn--block" onClick={sendCheck} disabled={busy !== ""}><Send aria-hidden="true" />{busy === "check" ? "Checking their site…" : "Send check"}</button>
          <p className="hint-line" style={{ textAlign: "center" }}>Opens your own email with the message and the check link.{checkUrl && <> Check: <a className="sg-link" href={checkUrl} target="_blank" rel="noreferrer">{hostOf(checkUrl)}{new URL(checkUrl).pathname}</a></>}</p>
        </>
      )}
      <div className="lead-actions">
        {draft ? (
          <button type="button" className="sg-btn sg-btn--secondary sg-btn--small" onClick={copy}><Copy aria-hidden="true" />{copied ? "Copied" : "Copy message"}</button>
        ) : (
          <button type="button" className="sg-btn sg-btn--secondary sg-btn--small" onClick={async () => { const d = await write(); if (d) mailto(d); }} disabled={busy !== ""}><Mail aria-hidden="true" />Open in email</button>
        )}
        <a className="sg-btn sg-btn--secondary sg-btn--small" href={linkedInFor(lead)} target="_blank" rel="noreferrer"><ExternalLink aria-hidden="true" />Open on LinkedIn</a>
      </div>
      {draft && !lead.website && <button type="button" className="sg-btn sg-btn--ghost" onClick={() => mailto(draft)}>Open in email</button>}
    </div>
  );
}
