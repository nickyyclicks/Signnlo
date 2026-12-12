"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, ThumbsUp, ThumbsDown, X, ArrowUp, Radar, ChevronRight, Square, Bookmark } from "lucide-react";
import type { Lead, Filters, SearchEvent, SignalKey } from "@/lib/types";
import { api, loadSearch, searchKey, storeSearch, initialsOf, timeOf, type StepState, type StoredSearch } from "@/lib/client";
import { Strength } from "./Strength";
import { Badges } from "./SignalBadge";
import { DraftBox } from "./DraftBox";

interface Props {
  scout?: { id: string; name: string; brief: string };
  initialBrief?: string;
  autostart?: boolean;
  searchesLeft: number;
}

const PAGE = 8;
const SIGNAL_FILTERS: { key: SignalKey | "all"; label: string }[] = [
  { key: "all", label: "All signals" }, { key: "new", label: "New business" }, { key: "slow", label: "Slow site" }, { key: "stale", label: "Stale site" },
  { key: "noSite", label: "No website" }, { key: "basics", label: "Missing basics" }, { key: "tech", label: "No booking or ordering" }, { key: "hire", label: "Hiring" },
];

export function SearchWorkspace({ scout, initialBrief = "", autostart = false, searchesLeft: initialLeft }: Props) {
  const router = useRouter();
  const key = searchKey(scout?.id);
  const [brief, setBrief] = useState(scout?.brief ?? initialBrief);
  const [composer, setComposer] = useState("");
  const [filters, setFilters] = useState<Filters | null>(null);
  const [steps, setSteps] = useState<StepState[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [running, setRunning] = useState(false);
  const [queue, setQueue] = useState(0);
  const [at, setAt] = useState("");
  const [left, setLeft] = useState(initialLeft);
  const [selected, setSelected] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [signal, setSignal] = useState<SignalKey | "all">("all");
  const [minScore, setMinScore] = useState(0);
  const [showUnverified, setShowUnverified] = useState(false);
  const [page, setPage] = useState(0);
  const [votes, setVotes] = useState<Record<string, boolean>>({});
  const [panelOpen, setPanelOpen] = useState(true);
  const [saved, setSaved] = useState(false);
  const ctrl = useRef<AbortController | null>(null);
  const started = useRef(false);

  const persist = useCallback((patch: Partial<StoredSearch>) => {
    const prev = loadSearch(key);
    storeSearch({ key, scoutId: scout?.id, scoutName: scout?.name ?? "Live search", brief, filters, leads, steps, at, ...prev, ...patch } as StoredSearch);
  }, [key, scout, brief, filters, leads, steps, at]);

  const run = useCallback(async (text: string) => {
    const b = text.trim();
    if (!b || running) return;
    setBrief(b); setError(""); setNotice(""); setSteps([]); setLeads([]); setSelected(null); setPage(0); setRunning(true); setQueue(0);
    const c = new AbortController();
    ctrl.current = c;
    let localSteps: StepState[] = [];
    let localLeads: Lead[] = [];
    let localFilters: Filters | null = null;
    let localNotice = "";
    const startedAt = new Date().toISOString();
    setAt(startedAt);
    try {
      const res = await fetch("/api/search", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ brief: b, scoutId: scout?.id }), signal: c.signal });
      if (!res.ok || !res.body) { const d = await res.json().catch(() => ({})); throw new Error(d.error ?? "The search could not start."); }
      const reader = res.body.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n");
        buf = lines.pop() ?? "";
        for (const line of lines) {
          if (!line.trim()) continue;
          const e = JSON.parse(line) as SearchEvent;
          if (e.type === "step") {
            const s: StepState = { id: e.id, title: e.title, state: e.state, count: e.count, note: e.note };
            localSteps = localSteps.some((x) => x.id === e.id) ? localSteps.map((x) => (x.id === e.id ? { ...x, ...s, count: s.count ?? x.count } : x)) : [...localSteps, s];
            setSteps(localSteps);
            if (e.id === "score" && e.state !== "live") setQueue(0);
          } else if (e.type === "leads") { localLeads = e.leads; setLeads(e.leads); }
          else if (e.type === "filters") { localFilters = e.filters; setFilters(e.filters); }
          else if (e.type === "queue") setQueue(e.seconds);
          else if (e.type === "notice") { localNotice = e.text; setNotice(e.text); }
          else if (e.type === "error") setError(e.message);
          else if (e.type === "done") setLeft(e.searchesLeft);
        }
      }
    } catch (err) {
      if (c.signal.aborted) setNotice("Search stopped. Results checked so far are below.");
      else setError((err as Error).message);
    } finally {
      setRunning(false);
      ctrl.current = null;
      storeSearch({ key, scoutId: scout?.id, scoutName: scout?.name ?? "Live search", brief: b, filters: localFilters, leads: localLeads, steps: localSteps, at: startedAt, notice: localNotice });
      router.refresh();
    }
  }, [running, scout, key, router]);

  useEffect(() => {
    const prev = loadSearch(key);
    if (prev && (!autostart || started.current)) {
      setBrief(prev.brief); setFilters(prev.filters); setLeads(prev.leads); setSteps(prev.steps); setAt(prev.at); setNotice(prev.notice ?? "");
      return;
    }
    if (autostart && !started.current && (scout?.brief || initialBrief)) { started.current = true; void run(scout?.brief || initialBrief); }
    else if (prev) { setBrief(prev.brief); setFilters(prev.filters); setLeads(prev.leads); setSteps(prev.steps); setAt(prev.at); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const visible = useMemo(() => leads.filter((l) =>
    (showUnverified || l.verified) &&
    (signal === "all" || l.signals.some((s) => s.key === signal)) &&
    l.score >= minScore &&
    (!query || `${l.name} ${l.address ?? ""} ${l.why}`.toLowerCase().includes(query.toLowerCase()))), [leads, showUnverified, signal, minScore, query]);
  const hidden = leads.filter((l) => !l.verified).length;
  const pageLeads = visible.slice(page * PAGE, page * PAGE + PAGE);
  const top = leads.find((l) => l.verified);
  const sel = leads.find((l) => l.id === selected) ?? null;
  const doneSteps = steps.filter((s) => s.state === "done").length;

  async function vote(l: Lead, up: boolean) {
    setVotes((v) => ({ ...v, [l.id]: up }));
    try { await api("/api/feedback", { body: { type: l.type, signals: l.signals.map((s) => s.key), up } }); } catch { /* a missed vote is fine */ }
  }

  async function saveScout() {
    try {
      const r = await api<{ scout: { id: string } }>("/api/scouts", { body: { brief, ranAt: at || undefined, count: leads.length } });
      setSaved(true);
      persist({});
      const stored = loadSearch(key);
      if (stored) storeSearch({ ...stored, key: searchKey(r.scout.id), scoutId: r.scout.id });
      router.push(`/app/scouts/${r.scout.id}`);
      router.refresh();
    } catch (e) { setError((e as Error).message); }
  }

  const leadHref = (l: Lead) => `/app/lead?s=${encodeURIComponent(key)}&id=${encodeURIComponent(l.id)}`;

  return (
    <>
      <main className="app__main">
        <div className="page-head">
          <div>
            <p className="sg-body-s sg-soft">{scout ? "Scouts" : "Results"}</p>
            <h1 className="sg-display-m">{scout?.name ?? "Live search"}</h1>
          </div>
          <div className="page-head__actions">
            {!panelOpen && <button type="button" className="sg-btn sg-btn--secondary sg-btn--small" onClick={() => setPanelOpen(true)}><Radar aria-hidden="true" />Ask Signnlo</button>}
            {scout ? <Link className="sg-btn sg-btn--secondary sg-btn--small" href={`/app/scouts/new?edit=${scout.id}`}>Edit brief</Link>
              : leads.length > 0 && !saved && <button type="button" className="sg-btn sg-btn--secondary sg-btn--small" onClick={saveScout}><Bookmark aria-hidden="true" />Save scout</button>}
            {running
              ? <button type="button" className="sg-btn sg-btn--secondary sg-btn--small" onClick={() => ctrl.current?.abort()}><Square aria-hidden="true" />Stop</button>
              : <button type="button" className="sg-btn sg-btn--primary sg-btn--small" onClick={() => run(brief)} disabled={!brief || left <= 0}>{leads.length ? "Search again" : "Search now"}</button>}
          </div>
        </div>

        {left <= 0 && !running && <p className="notice" style={{ marginBottom: "var(--space-4)" }}>You&apos;ve used today&apos;s searches. Searches are back at midnight Pacific time.</p>}
        {error && <p className="notice notice--error" role="alert" style={{ marginBottom: "var(--space-4)" }}>{error}</p>}

        {filters && (
          <div className="stack-s" style={{ marginBottom: "var(--space-4)" }}>
            <p className="sg-label sg-soft">Signnlo read this as</p>
            <div className="sg-chips">{filters.chips.map((c) => <span key={c} className="sg-chip" aria-pressed="true">{c}</span>)}</div>
          </div>
        )}

        {leads.length > 0 ? (
          <>
            <div className="sg-toolbar" style={{ marginBottom: "var(--space-4)" }}>
              <label className="sg-search"><Search aria-hidden="true" /><span className="sr-only">Search leads</span><input className="sg-input" placeholder="Search leads" value={query} onChange={(e) => { setQuery(e.target.value); setPage(0); }} /></label>
              <label className="sr-only" htmlFor="sig">Signal</label>
              <select id="sig" className="sg-chip" value={signal} onChange={(e) => { setSignal(e.target.value as SignalKey | "all"); setPage(0); }}>
                {SIGNAL_FILTERS.map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}
              </select>
              <button type="button" className="sg-chip" aria-pressed={minScore === 65} onClick={() => { setMinScore(minScore === 65 ? 0 : 65); setPage(0); }}>Score 65+</button>
              {hidden > 0 && <button type="button" className="sg-chip" aria-pressed={showUnverified} onClick={() => setShowUnverified(!showUnverified)}>Unverified <span className="sg-chip__count">{hidden}</span></button>}
            </div>

            <div className="sg-table-wrap only-desktop">
              <table className="sg-table results-table">
                <thead><tr><th colSpan={2}>Company and why now</th><th>Signal</th><th>Score</th><th><span className="sr-only">Feedback</span></th></tr></thead>
                <tbody>
                  {pageLeads.map((l) => (
                    <tr key={l.id} aria-selected={selected === l.id} onClick={() => { setSelected(l.id); setPanelOpen(true); }}>
                      <td><span className={`sg-avatar${l.id === top?.id ? " sg-avatar--ember" : ""}`}>{initialsOf(l.name)}</span></td>
                      <td>
                        <p className="sg-table__name"><Link href={leadHref(l)} style={{ textDecoration: "none" }} onClick={(e) => e.stopPropagation()}>{l.name}</Link> <span>{l.address ?? l.city}</span></p>
                        <p className="sg-table__sub">{l.why}{!l.verified && " Unverified: the name and website don't match."}</p>
                      </td>
                      <td><Badges signals={l.signals.slice(0, 1)} /></td>
                      <td><Strength score={l.score} hot={l.id === top?.id} /></td>
                      <td>
                        <div className="thumbs" onClick={(e) => e.stopPropagation()}>
                          <button type="button" className="sg-iconbtn" aria-label={`More like ${l.name}`} aria-pressed={votes[l.id] === true} onClick={() => vote(l, true)}><ThumbsUp aria-hidden="true" /></button>
                          <button type="button" className="sg-iconbtn" aria-label={`Fewer like ${l.name}`} aria-pressed={votes[l.id] === false} onClick={() => vote(l, false)}><ThumbsDown aria-hidden="true" /></button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="sg-pager">
                <span className="attribution">Showing {visible.length ? page * PAGE + 1 : 0} to {Math.min(visible.length, page * PAGE + PAGE)} of {visible.length}. Map data © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a></span>
                <span className="row">
                  <button type="button" className="sg-btn sg-btn--ghost sg-btn--small" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</button>
                  <button type="button" className="sg-btn sg-btn--ghost sg-btn--small" disabled={(page + 1) * PAGE >= visible.length} onClick={() => setPage(page + 1)}>Next</button>
                </span>
              </div>
            </div>

            <div className="only-phone stack-s">
              <ul className="sg-list">
                {visible.map((l) => (
                  <li key={l.id}>
                    <Link className="sg-row" href={leadHref(l)}>
                      <Strength score={l.score} hot={l.id === top?.id} />
                      <span className="sg-row__main"><p className="sg-row__title">{l.name}</p><p className="sg-row__sub">{l.why}</p></span>
                      <ChevronRight className="sg-row__chev" aria-hidden="true" />
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="attribution">Every reason links to its source. Map data © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>.</p>
            </div>
          </>
        ) : !running && (
          <div className="card stack-s">
            <p className="sg-title">{brief ? "Ready to search" : "Describe the clients you want"}</p>
            <p className="sg-body sg-soft">{brief ? `“${brief}”` : "Use the box on the right, for example: independent bakeries and cafés in Denver with slow or outdated websites."}</p>
            <p className="hint-line">Checks about 20 businesses live, in under a minute. Uses 1 of your {left} searches left today. Results stay in this browser tab only.</p>
          </div>
        )}
      </main>

      {panelOpen && (
        <aside className="sg-panel app__panel" aria-label="Ask Signnlo">
          <div className="sg-panel__head">
            <span className="sg-avatar" aria-hidden="true"><Radar width={20} height={20} /></span>
            <div style={{ flex: 1, minWidth: 0 }}>
              <p className="sg-panel__title">Ask Signnlo</p>
              <p className="sg-panel__sub">{running ? "Searching live now" : at ? `${scout?.name ?? "Live search"}, searched live at ${timeOf(at)}` : "Nothing runs until you click Search"}</p>
            </div>
            <button type="button" className="sg-iconbtn" aria-label="Close panel" onClick={() => setPanelOpen(false)}><X aria-hidden="true" /></button>
          </div>
          <div className="sg-panel__body">
            {brief && <p className="sg-bubble">{brief}</p>}
            {notice && <p className="notice notice--info">{notice}</p>}
            {steps.length > 0 && (
              <>
                <p className="sg-reply">{running ? "Here's what I'm checking right now. Every reason will link to its source." : "Here's what I checked just now. Every reason links to its source."}</p>
                <div className="sg-run" aria-live="polite">
                  <div className="sg-run__head"><span>{steps.length} steps{running && ` · ${doneSteps} done`}</span><span>{leads.length ? `${leads.length} businesses` : ""}</span></div>
                  {steps.map((s) => (
                    <div key={s.id} className={`sg-run__step${s.state === "live" ? " sg-run__step--live" : s.state === "wait" ? " sg-run__step--wait" : ""}`}>
                      <div style={{ minWidth: 0 }}>
                        <p className="sg-run__title">{s.title}</p>
                        <p className="sg-run__state">{s.state === "live" ? (s.id === "score" && queue > 0 ? `Starting in ${queue} seconds` : s.note ?? "Working") : s.state === "wait" ? "Waiting" : s.state === "error" ? s.note ?? "Didn't answer" : s.note ?? "Done"}</p>
                      </div>
                      <span className="sg-run__count">{s.count ?? ""}</span>
                    </div>
                  ))}
                </div>
                {running && <button type="button" className="sg-btn sg-btn--secondary sg-btn--small" onClick={() => ctrl.current?.abort()}><Square aria-hidden="true" />Stop search</button>}
              </>
            )}
            {sel && (
              <div className="stack-s">
                <p className="sg-reply">Here&apos;s a first message for <strong>{sel.name}</strong>. Nothing is sent: copy it into your own email, or open their LinkedIn.</p>
                <DraftBox key={sel.id} lead={sel} compact />
                <Link className="sg-btn sg-btn--ghost" href={leadHref(sel)}>Open the lead</Link>
              </div>
            )}
            {!sel && leads.length > 0 && !running && <p className="hint-line">Pick a business in the table to draft a first message.</p>}
          </div>
          <div className="sg-panel__foot">
            <form className="sg-composer" onSubmit={(e) => { e.preventDefault(); if (composer.trim()) { void run(composer); setComposer(""); } }}>
              <label className="sr-only" htmlFor="composer">Describe who you want</label>
              <textarea id="composer" rows={1} placeholder={brief ? "Describe a new search" : "Describe the clients you want"} value={composer} onChange={(e) => setComposer(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); (e.currentTarget.form as HTMLFormElement).requestSubmit(); } }} />
              <button type="submit" className="sg-send" aria-label="Start search" disabled={running || left <= 0}><ArrowUp aria-hidden="true" /></button>
            </form>
          </div>
        </aside>
      )}
    </>
  );
}
