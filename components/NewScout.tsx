"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bookmark, Sparkles, Plus } from "lucide-react";
import type { Filters } from "@/lib/types";
import { api } from "@/lib/client";

const ADD = [
  { label: "Slow on phones", phrase: "with slow websites" },
  { label: "Outdated sites", phrase: "with outdated websites" },
  { label: "No website", phrase: "with no website" },
  { label: "Newly registered", phrase: "newly registered in the last 90 days" },
  { label: "Independent only", phrase: "independent" },
  { label: "No online booking", phrase: "without online booking" },
  { label: "Hiring", phrase: "that are hiring" },
];

export function NewScout({ scout, bestClients, searchesLeft }: { scout?: { id: string; name: string; brief: string }; bestClients: string[]; searchesLeft: number }) {
  const router = useRouter();
  const [brief, setBrief] = useState(scout?.brief ?? "");
  const [name, setName] = useState(scout?.name ?? "");
  const [filters, setFilters] = useState<Filters | null>(null);
  const [matches, setMatches] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (brief.trim().length < 4) { setFilters(null); setMatches(null); return; }
    const t = setTimeout(async () => {
      try {
        const r = await api<{ filters: Filters; matches: number | null }>("/api/parse", { body: { brief, count: true } });
        setFilters(r.filters); setMatches(r.matches);
      } catch { /* preview is optional */ }
    }, 700);
    return () => clearTimeout(t);
  }, [brief]);

  async function save(go: boolean) {
    setBusy(true); setError("");
    try {
      if (scout) {
        await api(`/api/scouts/${scout.id}`, { method: "PATCH", body: { brief, name } });
        router.push(`/app/scouts/${scout.id}${go ? "?go=1" : ""}`);
      } else {
        const r = await api<{ scout: { id: string } }>("/api/scouts", { body: { brief, name } });
        router.push(`/app/scouts/${r.scout.id}${go ? "?go=1" : ""}`);
      }
      router.refresh();
    } catch (e) { setError((e as Error).message); setBusy(false); }
  }

  return (
    <main className="app__main">
      <div className="narrow stack" style={{ margin: 0, maxWidth: 640 }}>
        <h1 className="sg-display-m">{scout ? "Edit brief" : "New scout"}</h1>
        <div className="sg-field">
          <label className="sg-field__label" htmlFor="brief">Describe the clients you want</label>
          <textarea id="brief" className="sg-input textarea" value={brief} onChange={(e) => setBrief(e.target.value)} placeholder="Independent bakeries and cafés in Denver with slow or outdated websites" maxLength={500} />
          <p className="sg-field__hint">Plain English. Name a kind of business, a Colorado city, and what makes them need you.</p>
        </div>

        {filters && (
          <div className="stack-s">
            <p className="sg-label sg-soft">Signnlo read this as</p>
            <div className="sg-chips">
              {filters.chips.map((c) => <span key={c} className="sg-chip" aria-pressed="true">{c}</span>)}
              <button type="button" className="sg-chip" aria-expanded={adding} onClick={() => setAdding(!adding)}><Plus aria-hidden="true" />Add filter</button>
            </div>
            {adding && (
              <div className="sg-chips">
                {ADD.map((a) => <button key={a.label} type="button" className="sg-chip" onClick={() => { setBrief((b) => `${b.trim()} ${a.phrase}`); setAdding(false); }}>{a.label}</button>)}
              </div>
            )}
            {!filters.types.length && !filters.signals.includes("new") && <p className="notice">Name a kind of business, like bakeries, dentists or roofers, so Signnlo knows what to look for.</p>}
          </div>
        )}

        {bestClients.length > 0 && filters && (
          <p className="notice notice--info row" style={{ flexWrap: "nowrap", alignItems: "flex-start" }}><Sparkles aria-hidden="true" width={20} height={20} style={{ flex: "none" }} /><span>Scores also favor businesses like your best clients: {bestClients.slice(0, 2).map((c, i) => <span key={c}>{i > 0 && " and "}<strong>{c}</strong></span>)}.</span></p>
        )}

        {filters && (
          <div className="card stack-s">
            {matches != null && <p className="sg-heading">{matches} matches</p>}
            <p className="sg-title">Search the top 20 now?</p>
            <p className="sg-body-s sg-soft">Checks the 20 best matches live, about 45 seconds. Uses 1 of your {searchesLeft} searches left today.</p>
            <div className="row">
              <button type="button" className="sg-btn sg-btn--primary" onClick={() => save(true)} disabled={busy || searchesLeft <= 0}>Search now</button>
              <button type="button" className="sg-btn sg-btn--secondary" onClick={() => save(false)} disabled={busy}><Bookmark aria-hidden="true" />{scout ? "Save brief" : "Save scout"}</button>
            </div>
            <div className="sg-field">
              <label className="sg-field__label" htmlFor="name">Scout name</label>
              <input id="name" className="sg-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Denver bakeries" maxLength={60} />
            </div>
            <p className="hint-line">A saved scout runs again whenever you tap it. Nothing runs on its own. Map data © OpenStreetMap contributors.</p>
          </div>
        )}
        {error && <p className="notice notice--error" role="alert">{error}</p>}
      </div>
    </main>
  );
}
