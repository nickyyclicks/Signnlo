"use client";
import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search, BookOpen, ArrowUp, ChevronLeft, Building2, Wrench, Target, Heart, Zap, Megaphone, ChartColumn, Award, X } from "lucide-react";
import type { Playbook, SignalKey } from "@/lib/types";
import { TOPICS, topicProgress, overallProgress, questions, SIGNAL_CHOICES, type TopicId } from "@/lib/playbook";
import { api, hostOf } from "@/lib/client";

const ICONS = { Building2, Wrench, Target, Heart, Zap, Megaphone, ChartColumn, Award };
const COLOR: Record<string, string> = { broadcast: "var(--broadcast)", lilac: "var(--lilac-ink)", ember: "var(--ember-strong)", aqua: "var(--aqua-ink)", butter: "var(--butter-ink)" };
const PLACE: Record<TopicId, { r: number; a: number; anchor: "start" | "end" }> = {
  services: { r: 110, a: 140, anchor: "end" }, profile: { r: 110, a: 40, anchor: "start" },
  ideal: { r: 190, a: 165, anchor: "end" }, best: { r: 190, a: 15, anchor: "start" }, signals: { r: 190, a: 122, anchor: "end" }, voice: { r: 190, a: 58, anchor: "start" },
  market: { r: 270, a: 100, anchor: "end" }, proof: { r: 270, a: 22, anchor: "start" },
};

export function PlaybookView({ initial, startTopic }: { initial: Playbook; startTopic?: string }) {
  const router = useRouter();
  const [pb, setPb] = useState(initial);
  const [site, setSite] = useState(initial.website ? hostOf(initial.website) : "");
  const [reading, setReading] = useState(false);
  const [error, setError] = useState("");
  const qs = useMemo(() => questions(pb), [pb]);
  const firstOpen = () => {
    const t = startTopic && qs.findIndex((q) => q.topic === startTopic);
    if (typeof t === "number" && t >= 0) return t;
    const empty = (q: (typeof qs)[number]) => { const v = pb[q.field]; return Array.isArray(v) ? v.length === 0 : !v; };
    const i = qs.findIndex((q) => !pb.answered.includes(q.id) && empty(q));
    return i < 0 ? 0 : i;
  };
  const [qi, setQi] = useState(firstOpen);
  const q = qs[qi];
  const [draft, setDraft] = useState<string | string[]>(() => valueOf(initial, qs[firstOpen()]));
  const [add, setAdd] = useState("");
  const [note, setNote] = useState("");
  const progress = topicProgress(pb);
  const pct = overallProgress(pb);

  function go(i: number) { const n = (i + qs.length) % qs.length; setQi(n); setDraft(valueOf(pb, qs[n])); setAdd(""); }

  async function saveAnswer() {
    let value: unknown = draft;
    if (q.kind === "list" || q.kind === "many") value = [...(draft as string[]), ...(add.trim() ? [add.trim()] : [])];
    if (q.field === "signals") value = (value as string[]).map((l) => SIGNAL_CHOICES.find((s) => s.label === l)?.key).filter(Boolean) as SignalKey[];
    if (q.field === "voice") value = (draft as string).toLowerCase();
    try {
      const r = await api<{ playbook: Playbook }>("/api/playbook", { method: "PUT", body: { [q.field]: value, answered: [...new Set([...pb.answered, q.id])] } });
      setPb(r.playbook); router.refresh();
      const n = (qi + 1) % qs.length; setQi(n); setDraft(valueOf(r.playbook, qs[n])); setAdd("");
    } catch (e) { setError((e as Error).message); }
  }

  async function readSite() {
    setReading(true); setError("");
    try { const r = await api<{ playbook: Playbook }>("/api/playbook/read", { body: { website: site } }); setPb(r.playbook); setDraft(valueOf(r.playbook, q)); router.refresh(); }
    catch (e) { setError((e as Error).message); } finally { setReading(false); }
  }

  async function addFact(e: React.FormEvent) {
    e.preventDefault();
    if (!note.trim()) return;
    const summary = `${pb.summary} ${note.trim()}`.trim();
    const r = await api<{ playbook: Playbook }>("/api/playbook", { method: "PUT", body: { summary } }).catch(() => null);
    if (r) { setPb(r.playbook); setNote(""); }
  }

  const pos = (t: TopicId) => { const p = PLACE[t]; const rad = (p.a * Math.PI) / 180; return { x: 380 + p.r * Math.cos(rad), y: 300 - p.r * Math.sin(rad) }; };
  const toggle = (o: string) => setDraft((d) => (Array.isArray(d) ? (d.includes(o) ? d.filter((x) => x !== o) : [...d, o]) : o));
  const picked = Array.isArray(draft) ? draft : [];
  const options = q.kind === "list" ? picked : [...(q.options ?? []), ...picked.filter((d) => !(q.options ?? []).includes(d))];

  return (
    <>
      <main className="app__main">
        <div className="stack">
          <div>
            <h1 className="sg-display-m">Playbook</h1>
            <p className="sg-body sg-soft">What Signnlo knows about {pb.agencyName || "your agency"}. Scouts use it to pick, score and write.</p>
            <div className="row" style={{ marginTop: "var(--space-3)", gap: "var(--space-6)" }}>
              <span className="sg-label">{pct}% complete</span><span className="sg-label sg-muted">{pb.factsRead} facts</span>
            </div>
            <div className="sg-progress" style={{ maxWidth: 220, marginTop: "var(--space-2)" }}><i style={{ width: `${pct}%` }} /></div>
          </div>

          <section className="card stack-s">
            <div className="row" style={{ flexWrap: "nowrap", alignItems: "flex-start" }}>
              <span className="sg-topic__icon ic-aqua"><Search aria-hidden="true" /></span>
              <div style={{ flex: 1 }}>
                {pb.factsRead > 0 ? (
                  <><p className="sg-title" style={{ fontSize: 15 }}>Research done</p><p className="sg-body-s sg-soft">{pb.factsRead} facts read live from {hostOf(pb.website)}. Only your own agency is saved.</p></>
                ) : (
                  <form className="stack-s" onSubmit={(e) => { e.preventDefault(); void readSite(); }}>
                    <label className="sg-title" style={{ fontSize: 15 }} htmlFor="site">Your agency&apos;s website</label>
                    <div className="row" style={{ flexWrap: "nowrap" }}>
                      <input id="site" className="sg-input" value={site} onChange={(e) => setSite(e.target.value)} placeholder="riverastudio.co" inputMode="url" />
                      <button className="sg-btn sg-btn--primary sg-btn--small" type="submit" disabled={reading || !site}>{reading ? "Reading…" : "Read my site"}</button>
                    </div>
                    <p className="hint-line">Signnlo reads your homepage and up to two pages live to learn what you offer and who you work with. You check it and fix anything wrong.</p>
                  </form>
                )}
              </div>
            </div>
            {error && <p className="notice notice--error" role="alert">{error}</p>}
            <div className="pb-map only-desktop">
              <svg viewBox="0 0 760 330" role="img" aria-label="Your Playbook map">
                {[110, 190, 270].map((r) => <path key={r} d={`M${380 - r} 310 A${r} ${r} 0 0 1 ${380 + r} 310`} fill="none" stroke="var(--line)" strokeWidth="6" strokeLinecap="round" />)}
                {TOPICS.map((t) => {
                  const p = pos(t.id); const done = progress[t.id];
                  return (
                    <g key={t.id} style={{ cursor: "pointer" }} onClick={() => go(qs.findIndex((x) => x.topic === t.id))}>
                      <circle cx={p.x} cy={p.y} r={6 + done / 25} style={{ fill: done ? COLOR[t.color] : "var(--surface)", stroke: COLOR[t.color], strokeWidth: 2 }} />
                      <text x={p.x + (PLACE[t.id].anchor === "start" ? 14 : -14)} y={p.y + 5} textAnchor={PLACE[t.id].anchor}>{t.name.replace(" and competitors", "").replace(" and case studies", "")}</text>
                    </g>
                  );
                })}
                <text className="pb-center" x="380" y="282" textAnchor="middle">{pb.agencyName || "Your agency"}</text>
                <circle cx="380" cy="312" r="16" style={{ fill: "var(--ember)" }} />
              </svg>
            </div>
          </section>

          <section className="card card--tight topics" aria-label="Topics">
            {TOPICS.map((t) => {
              const Icon = ICONS[t.icon as keyof typeof ICONS];
              return (
                <button key={t.id} type="button" className="sg-topic" style={{ border: 0, background: "transparent", textAlign: "left", cursor: "pointer" }} aria-current={q.topic === t.id} onClick={() => go(qs.findIndex((x) => x.topic === t.id))}>
                  <span className={`sg-topic__icon ic-${t.color}`}><Icon aria-hidden="true" /></span>
                  <span className="sg-topic__name">{t.name}</span>
                  <span className="sg-topic__pct">{progress[t.id]}%</span>
                </button>
              );
            })}
          </section>
        </div>
      </main>

      <aside className="sg-panel app__panel" aria-label="Ask Signnlo">
        <div className="sg-panel__head">
          <span className="sg-avatar" aria-hidden="true"><BookOpen width={20} height={20} /></span>
          <div><p className="sg-panel__title">Ask Signnlo</p><p className="sg-panel__sub">Filling in your Playbook</p></div>
        </div>
        <div className="sg-panel__body">
          {pb.summary && <p className="sg-reply">{pb.summary}{pb.prices && ` Most projects are ${pb.prices}.`}</p>}
          <p className="hint-line">Text you add is sent to Google Gemini&apos;s free tier, which Google may use to improve its products. Keep it to public facts.</p>
          <div className="sg-question">
            <div className="sg-question__meta"><span>Question {qi + 1} of {qs.length}</span><span>{pct}% complete</span></div>
            <h2 className="sg-question__title">{q.title}</h2>
            <p className="sg-body-s sg-soft">{q.help}</p>
            {q.kind === "text" ? (
              <><label className="sr-only" htmlFor="ans">Your answer</label><textarea id="ans" className="sg-input textarea" value={draft as string} onChange={(e) => setDraft(e.target.value)} placeholder={q.placeholder} /></>
            ) : (
              <div className="stack-s" style={{ gap: "var(--space-2)" }}>
                {(q.kind === "pick" ? q.options! : options).map((o) => (
                  <button key={o} type="button" className="sg-option" aria-pressed={q.kind === "pick" ? (draft as string).toLowerCase() === o.toLowerCase() : (draft as string[]).includes(o)} onClick={() => toggle(o)}>{o}</button>
                ))}
                {q.kind === "list" && (draft as string[]).length === 0 && <p className="hint-line">Nothing here yet.</p>}
                {(q.kind === "list" || q.kind === "many") && (
                  <div className="sg-field">
                    <label className="sg-field__label" htmlFor="add">{q.kind === "list" ? "Add one" : "Add your own"}</label>
                    <input id="add" className="sg-input" value={add} placeholder={q.placeholder ?? "Type and save"} onChange={(e) => setAdd(e.target.value)}
                      onKeyDown={(e) => { if (e.key === "Enter" && add.trim()) { e.preventDefault(); setDraft((d) => [...(d as string[]), add.trim()]); setAdd(""); } }} />
                  </div>
                )}
              </div>
            )}
            <div className="row row--between">
              <button type="button" className="sg-btn sg-btn--ghost sg-btn--small" onClick={() => go(qi - 1)}><ChevronLeft aria-hidden="true" />Back</button>
              <span className="row">
                <button type="button" className="sg-btn sg-btn--ghost sg-btn--small" onClick={() => go(qi + 1)}>Skip</button>
                <button type="button" className="sg-btn sg-btn--primary sg-btn--small" onClick={saveAnswer}>Save answer</button>
              </span>
            </div>
          </div>
          {(pb.likes.length > 0 || pb.dislikes.length > 0) && (
            <div className="stack-s">
              <p className="sg-label sg-soft">Learned from your thumbs up and down</p>
              <div className="sg-chips">
                {pb.likes.map((l) => <span key={"l" + l} className="sg-badge sg-badge--won">{label(l)}</span>)}
                {pb.dislikes.map((l) => <span key={"d" + l} className="sg-badge sg-badge--stale"><X aria-hidden="true" />{label(l)}</span>)}
              </div>
            </div>
          )}
        </div>
        <div className="sg-panel__foot">
          <form className="sg-composer" onSubmit={addFact}>
            <label className="sr-only" htmlFor="fact">Tell Signnlo about your agency</label>
            <textarea id="fact" rows={1} placeholder="Tell Signnlo about your agency" value={note} onChange={(e) => setNote(e.target.value)} />
            <button type="submit" className="sg-send" aria-label="Add to Playbook"><ArrowUp aria-hidden="true" /></button>
          </form>
        </div>
      </aside>
    </>
  );
}

function label(k: string) { return SIGNAL_CHOICES.find((s) => s.key === k)?.label ?? k; }

function valueOf(pb: Playbook, q: ReturnType<typeof questions>[number]): string | string[] {
  const v = pb[q.field];
  if (q.field === "signals") return (v as SignalKey[]).map((k) => SIGNAL_CHOICES.find((s) => s.key === k)?.label ?? k);
  if (q.field === "voice") return (v as string) === "formal" ? "Formal" : "Friendly";
  if (Array.isArray(v)) return [...(v as string[])];
  return (v as string) ?? "";
}
