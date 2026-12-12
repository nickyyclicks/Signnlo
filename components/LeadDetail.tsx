"use client";
import { singular } from "@/lib/brief";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, Ellipsis } from "lucide-react";
import type { Lead } from "@/lib/types";
import { api, hostOf, loadSearch } from "@/lib/client";
import { Strength } from "./Strength";
import { Badges } from "./SignalBadge";
import { DraftBox } from "./DraftBox";
import { Empty } from "./Empty";

const fmt = (d: string) => new Date(d + (d.length === 10 ? "T12:00:00Z" : "")).toLocaleDateString("en-US", { month: "long", day: "numeric", year: new Date(d).getFullYear() === new Date().getFullYear() ? undefined : "numeric" });
const isToday = (d: string) => d.slice(0, 10) === new Date().toISOString().slice(0, 10);

export function LeadDetail() {
  const params = useSearchParams();
  const router = useRouter();
  const [lead, setLead] = useState<Lead | null | undefined>(undefined);
  const [top, setTop] = useState(false);
  const [saved, setSaved] = useState(false);
  const [menu, setMenu] = useState(false);
  const [msg, setMsg] = useState("");

  useEffect(() => {
    const s = loadSearch(params.get("s") ?? "");
    const l = s?.leads.find((x) => x.id === params.get("id")) ?? null;
    setLead(l);
    setTop(Boolean(l && s?.leads.find((x) => x.verified)?.id === l.id));
  }, [params]);

  if (lead === undefined) return null;
  if (!lead) return <Empty title="This lead is gone" text="Search results live only in the browser tab where you searched. Run the search again to see it, or save leads you want to keep." action="Go to Today" href="/app" />;

  async function save() {
    try {
      await api("/api/leads", { body: { name: lead!.name, website: lead!.website, city: lead!.city, type: lead!.type, score: lead!.score, why: lead!.why } });
      setSaved(true); setMsg("Saved to your pipeline. Its name, website and your notes are kept; nothing else.");
      router.refresh();
    } catch (e) { setMsg((e as Error).message); }
  }
  async function noContact() {
    try {
      await api("/api/dnc", { body: { name: lead!.name, website: lead!.website } });
      setMenu(false); setMsg(`${lead!.name} won't show up in your searches again.`);
    } catch (e) { setMsg((e as Error).message); }
  }

  return (
    <div className="lead-page stack">
      <div className="sg-appbar" style={{ padding: 0 }}>
        <button type="button" className="sg-iconbtn" aria-label="Back" onClick={() => router.back()}><ChevronLeft aria-hidden="true" /></button>
        <p className="sg-appbar__title">Lead</p>
        <div style={{ position: "relative" }}>
          <button type="button" className="sg-iconbtn" aria-label="More" aria-expanded={menu} onClick={() => setMenu(!menu)}><Ellipsis aria-hidden="true" /></button>
          {menu && (
            <div className="card card--tight" style={{ position: "absolute", right: 0, top: 48, zIndex: 5, width: 260, boxShadow: "var(--shadow-float)" }}>
              <button type="button" className="sg-btn sg-btn--ghost sg-btn--block" onClick={noContact}>They asked not to be contacted</button>
            </div>
          )}
        </div>
      </div>

      <div className="stack-s">
        <div className="lead-head">
          <h1>{lead.name}</h1>
          <Strength score={lead.score} hot={top} />
        </div>
        <p className="sg-body-s sg-soft">
          {singular(lead.type)} in {lead.city}, {lead.state}.{" "}
          {lead.website && <a className="sg-link" href={lead.website} target="_blank" rel="noreferrer">{hostOf(lead.website)}</a>}
          {lead.email && <> · <a className="sg-link" href={`mailto:${lead.email}`}>{lead.email}</a></>}
        </p>
        <Badges signals={lead.signals} />
        {!lead.verified && <p className="notice">Unverified: the business name and its website domain don&apos;t match. Check that it&apos;s the same business before you write.</p>}
        {lead.demo && <p className="notice notice--info">Sample business for demo mode. Its links don&apos;t lead anywhere real.</p>}
      </div>

      <section className="card stack-s" aria-labelledby="why">
        <h2 id="why" className="sg-title">Why it scored {lead.score}</h2>
        <ul className="sg-reasons">
          {lead.reasons.map((r) => (
            <li key={r.text}>{r.text} {r.source && !r.source.startsWith("#") && <a className="sg-link" href={r.source} target="_blank" rel="noreferrer">Source</a>}</li>
          ))}
        </ul>
        <p className="hint-line">Checked live at {new Date(lead.checkedAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).toLowerCase()}{lead.scoredBy === "gemini" ? ", ranked by Gemini from these facts" : ", scored by Signnlo's own checks"}.</p>
      </section>

      {lead.timeline.length > 0 && (
        <section className="stack-s" aria-labelledby="changed">
          <h2 id="changed" className="sg-heading">What changed</h2>
          <ol className="sg-timeline">
            {lead.timeline.map((t) => (
              <li key={t.when + t.what} className={`sg-timeline__item${t.kind === "change" ? " sg-timeline__item--change" : t.kind === "now" ? " sg-timeline__item--now" : ""}`}>
                <p className="sg-timeline__when">{isToday(t.when) ? "Today" : fmt(t.when)}</p>
                <p className="sg-timeline__what">{t.what} <a className="sg-link" href={t.source} target="_blank" rel="noreferrer">{t.sourceLabel}</a></p>
              </li>
            ))}
          </ol>
        </section>
      )}

      <DraftBox lead={lead} />

      {msg && <p className="notice notice--ok" role="status">{msg}</p>}
      {saved ? <Link className="sg-btn sg-btn--ghost" href="/app/pipeline">Open pipeline</Link> : <button type="button" className="sg-btn sg-btn--ghost" onClick={save}>Save lead</button>}
    </div>
  );
}
