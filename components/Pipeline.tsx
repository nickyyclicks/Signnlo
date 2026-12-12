"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import type { LeadStatus, SavedLead } from "@/lib/types";
import { api, hostOf } from "@/lib/client";
import { WinMark, usd } from "./WinMark";
import { Empty } from "./Empty";
import { STATUS_LABEL } from "./LeadsTable";

const COLS: LeadStatus[] = ["saved", "contacted", "meeting", "won"];

export function Pipeline({ initial }: { initial: SavedLead[] }) {
  const router = useRouter();
  const [leads, setLeads] = useState(initial);
  const [askValue, setAskValue] = useState<string | null>(null);
  const [value, setValue] = useState("");

  async function move(l: SavedLead, status: LeadStatus, v?: number | null) {
    const patch = { status, ...(v !== undefined ? { value: v } : {}) };
    setLeads((ls) => ls.map((x) => (x.id === l.id ? { ...x, ...patch } : x)));
    await api(`/api/leads/${l.id}`, { method: "PATCH", body: patch }).catch(() => {});
    router.refresh();
  }
  const total = leads.filter((l) => l.status === "won").reduce((s, l) => s + (Number(l.value) || 0), 0);
  const lost = leads.filter((l) => l.status === "lost").length;

  return (
    <div className="stack">
      <div className="page-head" style={{ margin: 0 }}>
        <div><h1 className="sg-display-m">Pipeline</h1><p className="sg-body-s sg-soft">Saved, Contacted, Meeting, Won. Mark a lead won with the deal value.{lost > 0 && ` ${lost} lost.`}</p></div>
        <div className="sg-win"><WinMark /><div><p className="sg-win__label">Won with Signnlo</p><p className="sg-win__amount">{usd(total)}</p></div></div>
      </div>
      {!leads.length ? (
        <Empty title="Your pipeline is empty" text="Save a lead from any search and it lands here, ready to move along as you talk." action="Start a search" href="/app/scouts/new" />
      ) : (
        <div className="sg-board">
          {COLS.map((c) => {
            const items = leads.filter((l) => l.status === c);
            return (
              <section key={c} className="sg-board__col" aria-label={STATUS_LABEL[c]}>
                <p className="sg-board__head">{STATUS_LABEL[c]} <span>{items.length}</span></p>
                {items.map((l) => (
                  <div key={l.id} className="sg-board__card stack-s" style={{ gap: "var(--space-2)" }}>
                    <div><p className="sg-board__name">{l.name}</p><p className="sg-board__meta">{c === "won" && l.value ? usd(Number(l.value)) : [l.city, hostOf(l.website)].filter(Boolean).join(" · ")}</p></div>
                    {askValue === l.id ? (
                      <form className="row" onSubmit={(e) => { e.preventDefault(); void move(l, "won", value ? Number(value.replace(/[^\d.]/g, "")) : null); setAskValue(null); setValue(""); }}>
                        <label className="sr-only" htmlFor={`val-${l.id}`}>Deal value</label>
                        <input id={`val-${l.id}`} className="sg-input" style={{ minHeight: 40, flex: 1 }} inputMode="numeric" placeholder="Deal value, $" value={value} onChange={(e) => setValue(e.target.value)} autoFocus />
                        <button className="sg-btn sg-btn--primary sg-btn--small" type="submit">Save</button>
                      </form>
                    ) : (
                      <div className="row">
                        {c !== "won" && <button type="button" className="sg-btn sg-btn--ghost sg-btn--small" onClick={() => (COLS[COLS.indexOf(c) + 1] === "won" ? setAskValue(l.id) : move(l, COLS[COLS.indexOf(c) + 1]))}>Move to {STATUS_LABEL[COLS[COLS.indexOf(c) + 1]].toLowerCase()}</button>}
                        {c !== "won" && <button type="button" className="sg-btn sg-btn--ghost sg-btn--small" onClick={() => move(l, "lost")}>Lost</button>}
                      </div>
                    )}
                  </div>
                ))}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
