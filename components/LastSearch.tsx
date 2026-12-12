"use client";
import { singular } from "@/lib/brief";
import { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { SignalKey } from "@/lib/types";
import { lastSearch, timeOf, hostOf, type StoredSearch } from "@/lib/client";
import { Strength } from "./Strength";
import { Badges } from "./SignalBadge";
import { BriefArches } from "./BriefArches";

const CHIPS: { key: SignalKey | "all"; label: string }[] = [{ key: "all", label: "All" }, { key: "new", label: "New" }, { key: "hire", label: "Hiring" }, { key: "slow", label: "Slow" }, { key: "stale", label: "Stale" }];

export function LastSearch({ view, searchesLeft = 0, perDay = 0, playbookSite = "" }: { view: "desktop" | "phone"; searchesLeft?: number; perDay?: number; playbookSite?: string }) {
  const [s, setS] = useState<StoredSearch | null | undefined>(undefined);
  const [chip, setChip] = useState<SignalKey | "all">("all");
  useEffect(() => { setS(lastSearch()); }, []);
  if (s === undefined) return null;
  const leads = (s?.leads ?? []).filter((l) => l.verified);
  const href = s ? (s.scoutId ? `/app/scouts/${s.scoutId}` : "/app/search") : "/app/scouts/new";
  const leadHref = (id: string) => `/app/lead?s=${encodeURIComponent(s!.key)}&id=${encodeURIComponent(id)}`;

  if (view === "desktop") {
    return (
      <section aria-labelledby="last">
        <div className="sg-section"><h2 id="last" className="sg-heading">Your last search</h2>{s && <Link className="sg-link sg-body-s" href={href}>Open results</Link>}</div>
        {leads.length ? (
          <ul className="sg-list">
            {leads.slice(0, 5).map((l, i) => (
              <li key={l.id}><Link className="sg-row" href={leadHref(l.id)}>
                <span className="score-row"><Strength score={l.score} hot={i === 0} /></span>
                <span className="sg-row__main"><p className="sg-row__title">{l.name}</p><p className="sg-row__sub">{l.why}</p></span>
                <ChevronRight className="sg-row__chev" aria-hidden="true" />
              </Link></li>
            ))}
          </ul>
        ) : (
          <div className="card stack-s">
            <p className="sg-title">No search in this tab yet</p>
            <p className="sg-body-s sg-soft">Results live only in the browser tab where you searched. Describe the clients you want and Signnlo checks about 20 Colorado businesses live, in under a minute.</p>
            <Link className="sg-btn sg-btn--primary sg-btn--small" href="/app/scouts/new" style={{ justifySelf: "start" }}>Start a search</Link>
          </div>
        )}
      </section>
    );
  }

  if (!leads.length) {
    return (
      <>
        <section className="sg-empty card">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="sg-empty__art" src="/brand/empty-listening.svg" alt="" width={200} height={125} />
          <h1 className="sg-empty__title">No searches yet</h1>
          <p className="sg-empty__text">Describe the clients you want and Signnlo checks about 20 Colorado businesses live, in under a minute.</p>
          <Link className="sg-btn sg-btn--primary sg-btn--small" href="/app/scouts/new">Start your first search</Link>
        </section>
        <section className="stack-s">
          <h2 className="sg-heading">Get set up</h2>
          <ul className="sg-list">
            <li><Link className="sg-row" href="/app/settings"><span className="sg-avatar sg-avatar--ember">1</span><span className="sg-row__main"><p className="sg-row__title">Add your logo to checks</p><p className="sg-row__sub">Prospects see your brand, not ours</p></span><ChevronRight className="sg-row__chev" aria-hidden="true" /></Link></li>
            <li><Link className="sg-row" href="/app/playbook"><span className="sg-avatar">2</span><span className="sg-row__main"><p className="sg-row__title">Check your Playbook</p><p className="sg-row__sub">{playbookSite ? `Signnlo read ${hostOf(playbookSite)}; fix anything wrong` : "Tell Signnlo what you offer"}</p></span><ChevronRight className="sg-row__chev" aria-hidden="true" /></Link></li>
            <li><Link className="sg-row" href="/app/playbook?topic=signals"><span className="sg-avatar">3</span><span className="sg-row__main"><p className="sg-row__title">Pick the signals you care about</p><p className="sg-row__sub">New businesses, hiring, slow sites, and more</p></span><ChevronRight className="sg-row__chev" aria-hidden="true" /></Link></li>
          </ul>
          <p className="hint-line">{searchesLeft} of {perDay} searches left today.</p>
        </section>
      </>
    );
  }

  const top = leads[0];
  const rest = leads.slice(1).filter((l) => chip === "all" || l.signals.some((x) => x.key === chip));
  const count = (k: SignalKey) => leads.slice(1).filter((l) => l.signals.some((x) => x.key === k)).length;
  const hot = leads.filter((l) => l.score >= 65).length;
  return (
    <>
      <section className="sg-brief" aria-label="Today">
        <BriefArches />
        <p className="sg-brief__date">{new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}</p>
        <p className="sg-brief__big">{hot}</p>
        <p className="sg-brief__text">businesses near {s!.filters?.area.city ?? "you"} need help right now, from your {timeOf(s!.at)} search.</p>
      </section>
      <section className="stack-s">
        <h2 className="sg-heading">Top lead</h2>
        <article className="sg-lead">
          <div className="sg-lead__top">
            <div><h3 className="sg-lead__name">{top.name}</h3><p className="sg-lead__place">{singular(top.type)} in {top.city}, {top.state}</p></div>
            <Strength score={top.score} hot />
          </div>
          <Badges signals={top.signals} />
          <p className="sg-lead__why">{top.why}</p>
          <div className="sg-lead__foot"><span className="sg-body-s sg-muted">Checked live at {timeOf(top.checkedAt)}</span><Link className="sg-btn sg-btn--primary sg-btn--small" href={leadHref(top.id)}>See lead</Link></div>
        </article>
      </section>
      {leads.length > 1 && (
        <section className="stack-s">
          <div className="sg-section" style={{ margin: 0 }}><h2 className="sg-heading">Also in this search</h2><Link className="sg-link sg-body-s" href={href}>See all {leads.length}</Link></div>
          <div className="sg-chips">
            {CHIPS.filter((c) => c.key === "all" || count(c.key as SignalKey) > 0).map((c) => (
              <button key={c.key} type="button" className="sg-chip" aria-pressed={chip === c.key} onClick={() => setChip(c.key)}>{c.label} <span className="sg-chip__count">{c.key === "all" ? leads.length - 1 : count(c.key as SignalKey)}</span></button>
            ))}
          </div>
          <ul className="sg-list">
            {rest.slice(0, 5).map((l) => (
              <li key={l.id}><Link className="sg-row" href={leadHref(l.id)}><Strength score={l.score} /><span className="sg-row__main"><p className="sg-row__title">{l.name}</p><p className="sg-row__sub">{l.why}</p></span><ChevronRight className="sg-row__chev" aria-hidden="true" /></Link></li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
