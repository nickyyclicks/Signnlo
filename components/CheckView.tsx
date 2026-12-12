"use client";
import { useState } from "react";
import type { WebsiteCheck } from "@/lib/types";
import { initialsOf } from "@/lib/client";

export function CheckView({ check, logoUrl }: { check: WebsiteCheck; logoUrl: string | null }) {
  const [current, setCurrent] = useState(0);
  const host = new URL(check.website).hostname.replace(/^www\./, "");
  const first = check.agency_person.split(" ")[0] || check.agency_name;
  const tested = new Date(check.tested_at).toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).replace(" AM", " am").replace(" PM", " pm");
  const reply = `mailto:${check.agency_email}?subject=${encodeURIComponent(`Re: the check of ${host}`)}`;
  return (
    <div style={{ minHeight: "100vh" }}>
      <header className="check-page__head">
        <div className="row" style={{ flexWrap: "nowrap", gap: "var(--space-3)" }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {logoUrl ? <img src={logoUrl} alt="" style={{ height: 40, width: "auto" }} /> : <span className="sg-avatar sg-avatar--ember">{initialsOf(check.agency_name)}</span>}
          <div><p className="sg-title" style={{ fontSize: 16 }}>{check.agency_name}</p><p className="sg-body-s sg-soft">{[check.agency_person, check.agency_line].filter(Boolean).join(", ")}</p></div>
        </div>
        <div className="row">
          {check.agency_email && <a className="sg-btn sg-btn--primary sg-btn--small" href={reply}>Reply to {first}</a>}
        </div>
      </header>
      <main className="check-page__body">
        <div className="stack-s">
          <h1 className="sg-display-l">A quick check of {host}</h1>
          <p className="sg-body sg-soft">{check.notes.length === 1 ? "One thing" : `${["", "One", "Two", "Three"][check.notes.length] ?? check.notes.length} things`} that would help more people find you and contact you from their phone. Tap a pin to read it.</p>
          <div className="sg-check">
            <div className="sg-check__bar"><i /><i /><i /><span style={{ marginLeft: 8 }}>{host}, phone view, tested {tested}</span></div>
            <div className="sg-check__page check-shot">
              {check.screenshot ? (
                <div className="check-shot__frame">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={check.screenshot} alt={`${host} on a phone`} />
                  {check.notes.map((n, i) => (
                    <button key={n.title} type="button" className={`sg-pin${n.resolved ? " sg-pin--resolved" : ""}`} style={{ left: `${n.x}%`, top: `${n.y}%` }} aria-current={current === i} aria-label={`Note ${i + 1}: ${n.title}`} onClick={() => setCurrent(i)}>{i + 1}</button>
                  ))}
                </div>
              ) : (
                <div className="check-shot__frame" style={{ minHeight: 480 }}>
                  <p className="check-shot__empty">A phone screenshot appears here when PageSpeed has one.</p>
                  {check.notes.map((n, i) => (
                    <button key={n.title} type="button" className="sg-pin" style={{ left: `${n.x}%`, top: `${n.y}%` }} aria-current={current === i} aria-label={`Note ${i + 1}: ${n.title}`} onClick={() => setCurrent(i)}>{i + 1}</button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        <aside className="stack-s" aria-label="Notes">
          <h2 className="sg-heading">{check.notes.length} notes</h2>
          <div>
            {check.notes.map((n, i) => (
              <div key={n.title} className="sg-note" onClick={() => setCurrent(i)}>
                <span className={`sg-note__num${current === i ? " sg-note__num--current" : ""}`}>{i + 1}</span>
                <div><p className="sg-note__title">{n.title}</p><p className="sg-note__text">{n.text}</p>{n.reply && <p className="sg-note__reply">{n.reply}</p>}</div>
              </div>
            ))}
          </div>
          <p className="hint-line" style={{ marginTop: "var(--space-4)" }}>Speed measured with Google PageSpeed Insights. Made with Signnlo. This page is deleted after 30 days.</p>
        </aside>
      </main>
    </div>
  );
}
