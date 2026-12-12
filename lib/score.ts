// Turns checked facts into signals, a timeline, a code score and the compact facts sent to Gemini.
// Every fact carries its source URL and the time it was checked ("No source, no fact").
import type { Fact, Lead, Signal, SignalKey, TimelineItem, Filters, Playbook } from "./types";
import type { SiteFacts } from "./sources/website";
import type { SiteHistory } from "./sources/wayback";
import type { SpeedFacts } from "./sources/pagespeed";
import { monthDay } from "./time";

export interface Candidate {
  id: string;
  name: string;
  type: string;
  city: string;
  street?: string;
  website?: string;
  osmEmail?: string;
  osmUrl?: string;
  registerUrl?: string;
  registeredOn?: string;
  site?: SiteFacts;
  history?: SiteHistory | null;
  speed?: SpeedFacts | null;
  verified: boolean;
}

const BOOKING_TYPES = /yoga|gym|salon|barber|beauty|spa|dentist|physical|clinic|vet|pet|photograph|childcare|plumb|electric|roof|landscap|auto|lawyer|account/i;
const ORDERING_TYPES = /bakeri|caf|restaurant|bar|brewer|food|cater|florist|boutique|book/i;

export const SIGNAL_LABEL: Record<SignalKey, string> = {
  new: "New business", slow: "Slow site", stale: "Stale site", basics: "Missing basics", noSite: "No website", tech: "No online booking", hire: "Hiring",
};

const yearsAgo = (iso: string) => (Date.now() - new Date(iso).getTime()) / (365.25 * 86400_000);
const daysAgo = (iso: string) => Math.floor((Date.now() - new Date(iso).getTime()) / 86400_000);

export function buildEvidence(c: Candidate) {
  const facts: Fact[] = [];
  const signals: Signal[] = [];
  const timeline: TimelineItem[] = [];
  const now = new Date().toISOString();
  const s = c.site;
  const siteSrc = s?.finalUrl ?? c.website ?? "";

  if (c.registeredOn && c.registerUrl) {
    const d = daysAgo(c.registeredOn);
    facts.push({ key: "registered", text: `Registered with the Colorado Secretary of State on ${monthDay(c.registeredOn)} (${d} days ago)`, source: c.registerUrl, checkedAt: now });
    timeline.push({ when: c.registeredOn, what: "Registered with the Colorado Secretary of State.", source: c.registerUrl, sourceLabel: "Source", kind: "past" });
    if (d <= 90) signals.push({ key: "new", label: SIGNAL_LABEL.new, detail: `Registered ${monthDay(c.registeredOn)}`, source: c.registerUrl });
  }
  if (c.osmUrl) facts.push({ key: "listed", text: `Listed on OpenStreetMap as ${c.type.toLowerCase()} in ${c.city}`, source: c.osmUrl, checkedAt: now });

  if (!c.website || (s && !s.ok && !s.blockedByRobots)) {
    const why = !c.website ? "No website listed" : `Website does not work: ${s?.error?.toLowerCase()}`;
    facts.push({ key: "nosite", text: why, source: c.osmUrl ?? c.registerUrl ?? siteSrc, checkedAt: now });
    signals.push({ key: "noSite", label: SIGNAL_LABEL.noSite, detail: why, source: c.osmUrl ?? c.registerUrl ?? siteSrc });
  }

  if (s?.ok) {
    if (!s.https) facts.push({ key: "nohttps", text: "Site has no HTTPS (browsers mark it not secure)", source: s.finalUrl, checkedAt: s.checkedAt });
    if (s.titleIsGeneric) facts.push({ key: "notitle", text: s.title ? `Page title is just "${s.title}"` : "No page title for Google", source: s.finalUrl, checkedAt: s.checkedAt });
    if (!s.hasViewport) facts.push({ key: "nomobile", text: "No mobile layout (no viewport setting)", source: s.finalUrl, checkedAt: s.checkedAt });
    if (s.pdfMenu) facts.push({ key: "pdfmenu", text: "Menu or prices are a PDF", source: s.pdfMenu, checkedAt: s.checkedAt });
    const basics = facts.filter((f) => ["nohttps", "notitle", "nomobile", "pdfmenu"].includes(f.key));
    if (basics.length) signals.push({ key: "basics", label: SIGNAL_LABEL.basics, detail: basics.map((b) => b.text).join("; "), source: s.finalUrl });

    const needsBooking = BOOKING_TYPES.test(c.type) && !s.booking;
    const needsOrdering = ORDERING_TYPES.test(c.type) && !s.ordering;
    if (needsBooking) facts.push({ key: "nobooking", text: "No online booking found on the homepage", source: s.finalUrl, checkedAt: s.checkedAt });
    if (needsOrdering) facts.push({ key: "noordering", text: "No online ordering found on the homepage", source: s.finalUrl, checkedAt: s.checkedAt });
    if (s.oldBuilder && s.builder) facts.push({ key: "oldbuilder", text: `Built with ${s.builder}, an old site builder`, source: s.finalUrl, checkedAt: s.checkedAt });
    if (needsBooking || needsOrdering || s.oldBuilder) signals.push({ key: "tech", label: needsOrdering && !needsBooking ? "No online ordering" : s.oldBuilder && !needsBooking ? "Old site builder" : SIGNAL_LABEL.tech, detail: "", source: s.finalUrl });

    if (s.copyrightYear) facts.push({ key: "copyright", text: `Copyright line says ${s.copyrightYear}`, source: s.finalUrl, checkedAt: s.checkedAt });
    if (!s.instagram) facts.push({ key: "noinstagram", text: "No Instagram linked from the site", source: s.finalUrl, checkedAt: s.checkedAt });
    if (s.careers || s.jobBoard) {
      const src = s.jobBoard ?? s.careers!;
      facts.push({ key: "hiring", text: s.jobBoard ? "Has a public job board" : "Has a careers page", source: src, checkedAt: s.checkedAt });
      signals.push({ key: "hire", label: SIGNAL_LABEL.hire, detail: "Careers page on its own site", source: src });
    }
  }

  const h = c.history;
  if (h?.firstSeen && h.firstUrl) timeline.push({ when: h.firstSeen, what: "Website first appeared.", source: h.firstUrl, sourceLabel: "Snapshot", kind: "change" });
  if (h?.lastChange && h.lastUrl && h.lastChange !== h.firstSeen) timeline.push({ when: h.lastChange, what: "Website last changed.", source: h.lastUrl, sourceLabel: "Snapshot", kind: "change" });
  const staleByHistory = h?.lastChange ? yearsAgo(h.lastChange) >= 2 : false;
  const staleByCopyright = s?.copyrightYear ? new Date().getFullYear() - s.copyrightYear >= 3 : false;
  if (h?.lastChange && h.lastUrl) facts.push({ key: "lastchange", text: `Site last changed ${monthDay(h.lastChange)} (Wayback Machine)`, source: h.lastUrl, checkedAt: now });
  if (staleByHistory || staleByCopyright) {
    const src = staleByHistory ? h!.lastUrl! : s!.finalUrl;
    const yr = staleByHistory ? new Date(h!.lastChange!).getFullYear() : s!.copyrightYear;
    signals.push({ key: "stale", label: SIGNAL_LABEL.stale, detail: `Site last updated in ${yr}`, source: src });
  }

  const sp = c.speed;
  if (sp?.lcpSeconds) {
    facts.push({ key: "speed", text: `Takes ${sp.lcpSeconds} s to load on a phone (PageSpeed, mobile${sp.performance != null ? `, score ${sp.performance}` : ""})`, source: sp.reportUrl, checkedAt: sp.testedAt });
    if (sp.lcpSeconds > 4) signals.push({ key: "slow", label: SIGNAL_LABEL.slow, detail: `${sp.lcpSeconds} s on mobile`, source: sp.reportUrl });
    if (sp.biggestImage && sp.biggestImage.kb > 500) facts.push({ key: "bigimage", text: `One image is ${(sp.biggestImage.kb / 1024).toFixed(1)} MB`, source: sp.reportUrl, checkedAt: sp.testedAt });
  }
  if (s?.ok) {
    const issues = [sp?.lcpSeconds ? `Takes ${sp.lcpSeconds} seconds to load on a phone` : null, s.titleIsGeneric ? "no page title" : null].filter(Boolean).join(", ");
    timeline.push({ when: (sp?.testedAt ?? s.checkedAt).slice(0, 10), what: issues ? `${issues.replace(/^./, (x) => x.toUpperCase())}.` : "Checked the site.", source: sp?.reportUrl ?? s.finalUrl, sourceLabel: "Test", kind: "now" });
  }
  timeline.sort((a, b) => a.when.localeCompare(b.when));
  return { facts, signals, timeline };
}

/** Code score, used on its own when Gemini can't be asked and as the base Gemini adjusts. */
export function codeScore(c: Candidate, signals: Signal[], f: Filters, pb?: Playbook | null) {
  let score = 30;
  const has = (k: SignalKey) => signals.some((s) => s.key === k);
  if (has("new")) score += 22;
  if (has("noSite")) score += c.registeredOn ? 22 : 14;
  if (has("slow")) score += Math.min(20, 8 + Math.round(((c.speed?.lcpSeconds ?? 5) - 4) * 2.5));
  if (has("stale")) score += 12;
  if (has("basics")) score += 8;
  if (has("tech")) score += 7;
  if (has("hire")) score += 9;
  const wanted = f.signals.filter((k) => has(k)).length;
  score += wanted * 6; // the signals the customer asked for count more
  if (signals.length >= 3) score += 5; // signals stack
  if (pb?.idealClients.some((t) => c.type.toLowerCase().includes(t.toLowerCase().replace(/s$/, "")))) score += 6;
  if (pb?.likes.some((l) => l === c.type || signals.some((s) => s.key === l))) score += 3;
  if (pb?.dislikes.some((l) => l === c.type)) score -= 8;
  if (!c.verified) score -= 15;
  return Math.max(5, Math.min(99, score));
}

export function codeWhy(c: Candidate, signals: Signal[], facts: Fact[]) {
  const parts: string[] = [];
  const f = (k: string) => facts.find((x) => x.key === k);
  if (f("registered")) parts.push(`Registered ${monthDay(c.registeredOn!)}`);
  if (f("speed") && c.speed?.lcpSeconds && c.speed.lcpSeconds > 4) parts.push(`${c.speed.lcpSeconds} s on mobile`);
  if (f("pdfmenu")) parts.push("menu is a PDF");
  if (f("notitle")) parts.push("no page titles");
  if (signals.some((s) => s.key === "stale")) parts.push(signals.find((s) => s.key === "stale")!.detail.toLowerCase());
  if (signals.some((s) => s.key === "noSite")) parts.push("no website yet");
  if (f("nobooking")) parts.push("no online booking");
  if (f("noordering")) parts.push("no online ordering");
  if (f("hiring")) parts.push("hiring");
  if (!parts.length) return "Checked live; nothing urgent found.";
  const s = parts.slice(0, 3).join(", ");
  return s[0].toUpperCase() + s.slice(1) + ".";
}

export function toLead(c: Candidate, f: Filters, pb?: Playbook | null): Lead {
  const { facts, signals, timeline } = buildEvidence(c);
  const score = codeScore(c, signals, f, pb);
  const s = c.site;
  return {
    id: c.id, name: c.name, type: c.type, city: c.city, state: "CO", address: c.street,
    website: s?.finalUrl ?? c.website, email: s?.email ?? c.osmEmail,
    linkedin: s?.linkedin ?? undefined,
    socials: { instagram: s?.instagram ?? undefined, facebook: s?.facebook ?? undefined, yelp: s?.yelp ?? undefined },
    osmUrl: c.osmUrl, registerUrl: c.registerUrl, registeredOn: c.registeredOn,
    verified: c.verified, score,
    why: codeWhy(c, signals, facts),
    reasons: facts.filter((x) => !["listed", "noinstagram", "copyright"].includes(x.key)).slice(0, 4).map((x) => ({ text: x.text, source: x.source })),
    signals: orderSignals(signals, f), facts, timeline, scoredBy: "code", checkedAt: new Date().toISOString(),
    screenshot: c.speed?.screenshot ?? undefined,
  };
}

function orderSignals(signals: Signal[], f: Filters) {
  const rank: SignalKey[] = ["new", "slow", "hire", "stale", "noSite", "basics", "tech"];
  return [...signals].sort((a, b) => {
    const wa = f.signals.includes(a.key) ? -10 : 0;
    const wb = f.signals.includes(b.key) ? -10 : 0;
    return wa + rank.indexOf(a.key) - (wb + rank.indexOf(b.key));
  });
}

// ---------- Gemini: one request per search ----------

export const SCORE_SCHEMA = {
  type: "ARRAY",
  items: {
    type: "OBJECT",
    properties: {
      id: { type: "STRING" },
      score: { type: "INTEGER" },
      why: { type: "STRING" },
      reasons: { type: "ARRAY", items: { type: "OBJECT", properties: { fact: { type: "STRING" }, text: { type: "STRING" } }, required: ["fact", "text"] } },
    },
    required: ["id", "score", "why", "reasons"],
  },
};

export function scorePrompt(brief: string, leads: Lead[], pb: Playbook | null) {
  const agency = pb ? {
    agency: pb.agencyName, city: pb.city, offers: pb.services.slice(0, 8), ideal_clients: pb.idealClients.slice(0, 8),
    best_client_types: pb.bestClients.length ? "see ideal_clients" : undefined, cares_about: pb.signals, likes: pb.likes.slice(0, 10), dislikes: pb.dislikes.slice(0, 10),
  } : null;
  const businesses = leads.map((l) => ({
    id: l.id, name: l.name, type: l.type, city: l.city, verified: l.verified,
    facts: l.facts.filter((f) => f.key !== "listed").map((f) => ({ fact: f.key, text: f.text })),
  }));
  return [
    "You rank local US businesses for a small marketing, web or design agency. Every business and fact below comes from public sources checked a moment ago.",
    "Rules: Use only the facts given. Never invent a business, a fact, a number or a person's name. Do not mention people.",
    "Score each business 0 to 100: how likely it needs this agency's help right now. Several signals together score higher than one. Businesses that fit the agency's ideal clients score higher. Unverified businesses score lower.",
    "For each business write `why`: one plain sentence of at most 22 words, American English, no exclamation marks, naming the concrete facts.",
    "Give 2 to 4 `reasons`, each pointing at one fact by its `fact` key, rewritten as a short plain sentence.",
    `What the agency asked for: ${JSON.stringify(brief)}`,
    `The agency (its own public profile): ${JSON.stringify(agency)}`,
    `Businesses: ${JSON.stringify(businesses)}`,
  ].join("\n\n");
}

export interface GeminiScore { id: string; score: number; why: string; reasons: { fact: string; text: string }[] }

/** Merge Gemini's ranking in, dropping any reason that doesn't point at a real, sourced fact. */
export function applyGemini(leads: Lead[], scores: GeminiScore[]): Lead[] {
  const byId = new Map(scores.map((s) => [s.id, s]));
  return leads.map((l) => {
    const s = byId.get(l.id);
    if (!s) return l;
    const reasons = (s.reasons ?? []).map((r) => {
      const fact = l.facts.find((f) => f.key === r.fact);
      return fact ? { text: String(r.text).slice(0, 200), source: fact.source } : null;
    }).filter((r): r is { text: string; source: string } => Boolean(r));
    const score = Math.max(0, Math.min(100, Math.round(Number(s.score))));
    if (!Number.isFinite(score) || !reasons.length) return l;
    const blend = Math.round(score * 0.7 + l.score * 0.3); // keep code checks in the score so one odd answer can't dominate
    return { ...l, score: l.verified ? blend : Math.min(blend, 60), why: String(s.why).slice(0, 240), reasons: reasons.slice(0, 4), scoredBy: "gemini" as const };
  });
}

export function strengthLevel(score: number): 1 | 2 | 3 {
  return score >= 80 ? 3 : score >= 65 ? 2 : 1;
}
