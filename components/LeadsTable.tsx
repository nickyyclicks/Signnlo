"use client";
import { Fragment, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, Download, Trash2 } from "lucide-react";
import type { LeadStatus, SavedLead } from "@/lib/types";
import { api, hostOf, initialsOf } from "@/lib/client";
import { Strength } from "./Strength";
import { Empty } from "./Empty";

export const STATUS_LABEL: Record<LeadStatus, string> = { saved: "Saved", contacted: "Contacted", meeting: "Meeting", won: "Won", lost: "Lost" };
const STATUS_CLASS: Record<LeadStatus, string> = { saved: "new", contacted: "contacted", meeting: "meeting", won: "won", lost: "" };

export function LeadsTable({ initial, csv, limit }: { initial: SavedLead[]; csv: boolean; limit: number | null }) {
  const router = useRouter();
  const [leads, setLeads] = useState(initial);
  const [q, setQ] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function update(id: string, patch: Partial<SavedLead>) {
    setLeads((ls) => ls.map((l) => (l.id === id ? { ...l, ...patch } : l)));
    try { await api(`/api/leads/${id}`, { method: "PATCH", body: patch }); router.refresh(); } catch (e) { setError((e as Error).message); }
  }
  async function remove(id: string) {
    setLeads((ls) => ls.filter((l) => l.id !== id));
    try { await api(`/api/leads/${id}`, { method: "DELETE" }); router.refresh(); } catch (e) { setError((e as Error).message); }
  }

  const shown = leads.filter((l) => !q || `${l.name} ${l.city ?? ""} ${l.notes}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <>
      <div className="page-head">
        <div><h1 className="sg-display-m">Saved leads</h1><p className="sg-body-s sg-soft">The only businesses Signnlo keeps, because you saved them.{limit != null && ` ${leads.length} of ${limit} on your plan.`}</p></div>
        {csv && leads.length > 0 && <a className="sg-btn sg-btn--secondary sg-btn--small" href="/api/export"><Download aria-hidden="true" />Export CSV</a>}
      </div>
      {error && <p className="notice notice--error" role="alert">{error}</p>}
      {!leads.length ? (
        <Empty title="No saved leads yet" text="Open a lead from a search and tap Save lead. Its name, website and your notes are kept here." action="Start a search" href="/app/scouts/new" />
      ) : (
        <div className="stack-s">
          <div className="sg-toolbar"><label className="sg-search"><Search aria-hidden="true" /><span className="sr-only">Search saved leads</span><input className="sg-input" placeholder="Search leads" value={q} onChange={(e) => setQ(e.target.value)} /></label></div>
          <div className="sg-table-wrap">
            <table className="sg-table">
              <thead><tr><th colSpan={2}>Company</th><th>Score</th><th>Status</th><th>Deal value</th><th><span className="sr-only">Actions</span></th></tr></thead>
              <tbody>
                {shown.map((l) => (
                  <Fragment key={l.id}>
                    <tr aria-selected={open === l.id}>
                      <td style={{ width: 48, paddingRight: 0 }}><span className="sg-avatar">{initialsOf(l.name)}</span></td>
                      <td>
                        <p className="sg-table__name">{l.name}</p>
                        <p className="sg-table__sub">{[l.city, l.website ? hostOf(l.website) : null].filter(Boolean).join(" · ")}{l.why ? ` · ${l.why}` : ""}</p>
                      </td>
                      <td>{l.score != null ? <Strength score={l.score} /> : null}</td>
                      <td>
                        <label className="sr-only" htmlFor={`st-${l.id}`}>Status</label>
                        <span className={`sg-status sg-status--${STATUS_CLASS[l.status]}`}>
                          <select id={`st-${l.id}`} className="sg-status" style={{ border: 0, background: "transparent", padding: 0 }} value={l.status} onChange={(e) => update(l.id, { status: e.target.value as LeadStatus })}>
                            {Object.entries(STATUS_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                          </select>
                        </span>
                      </td>
                      <td>{l.status === "won" ? (
                        <><label className="sr-only" htmlFor={`v-${l.id}`}>Deal value in dollars</label><input id={`v-${l.id}`} className="sg-input" style={{ minHeight: 40, width: 120 }} inputMode="numeric" placeholder="$" defaultValue={l.value ?? ""} onBlur={(e) => update(l.id, { value: e.target.value ? Number(e.target.value.replace(/[^\d.]/g, "")) : null })} /></>
                      ) : <span className="sg-muted">-</span>}</td>
                      <td><div className="row" style={{ justifyContent: "flex-end", flexWrap: "nowrap" }}>
                        <button type="button" className="sg-btn sg-btn--ghost sg-btn--small" onClick={() => setOpen(open === l.id ? null : l.id)}>Notes</button>
                        <button type="button" className="sg-iconbtn" aria-label={`Remove ${l.name}`} onClick={() => remove(l.id)}><Trash2 aria-hidden="true" /></button>
                      </div></td>
                    </tr>
                    {open === l.id && (
                      <tr><td colSpan={6}>
                        <label className="sg-field__label" htmlFor={`n-${l.id}`}>Your notes (private, never sent to Gemini)</label>
                        <textarea id={`n-${l.id}`} className="sg-input textarea" defaultValue={l.notes} onBlur={(e) => update(l.id, { notes: e.target.value })} />
                      </td></tr>
                    )}
                  </Fragment>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </>
  );
}
