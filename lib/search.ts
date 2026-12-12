// The live search: runs only when the customer clicks, streams each step, stores nothing.
import { config, isDemo } from "./config";
import type { Filters, Lead, Playbook, SearchEvent } from "./types";
import { findPlaces } from "./sources/overpass";
import { newRegistrations, type RegisterEntry } from "./sources/colorado";
import { checkWebsite, nameMatchesDomain } from "./sources/website";
import { siteHistory } from "./sources/wayback";
import { pageSpeed } from "./sources/pagespeed";
import { normalizeWebsite } from "./net";
import { pool, sleep } from "./limiter";
import { applyGemini, scorePrompt, SCORE_SCHEMA, toLead, codeScore, buildEvidence, type Candidate, type GeminiScore } from "./score";
import { askGemini, geminiWaitSeconds, GeminiUnavailable } from "./gemini";
import { demoLeads } from "./demo";
import { pacificDay } from "./time";

export interface SearchInput {
  brief: string;
  filters: Filters;
  playbook: Playbook | null;
  doNotContact: string[]; // lowercase names and domains
  ownGeminiKey?: string | null;
  signal: AbortSignal;
}

const norm = (s: string) => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/\b(llc|inc|co|company|the|ltd|pllc)\b/g, "").replace(/[^a-z0-9]/g, "");

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

function blocked(dnc: string[], name: string, website?: string) {
  const n = norm(name);
  let host = "";
  try { host = website ? new URL(website).hostname.replace(/^www\./, "") : ""; } catch { /* ignore */ }
  return dnc.some((d) => d === n || (host && d === host));
}

export async function* runSearch(input: SearchInput): AsyncGenerator<SearchEvent> {
  const { filters: f, signal } = input;
  yield { type: "filters", filters: f };

  const steps = {
    osm: f.types.length ? "Businesses in OpenStreetMap" : "",
    register: `Colorado register: opened in the last ${f.newWithinDays ?? 90} days`,
    sites: `Websites of the top ${config.searchSize} checked`,
    history: "Site history, Wayback Machine",
    speed: `Speed on phones, PageSpeed (top ${config.pagespeedTop})`,
    score: "Scoring with Gemini",
  };
  const useRegister = f.signals.includes("new") || !f.types.length;
  for (const [id, title] of Object.entries(steps)) {
    if (!title || (id === "register" && !useRegister)) continue;
    yield { type: "step", id, title, state: "wait" };
  }

  if (isDemo()) { yield* demoRun(f, steps, useRegister, signal); return; }

  // 1. Find businesses
  let places: Awaited<ReturnType<typeof findPlaces>> = [];
  if (f.types.length) {
    yield { type: "step", id: "osm", title: steps.osm, state: "live", note: `Asking OpenStreetMap about ${f.area.label}` };
    try {
      places = await findPlaces(f, signal);
      if (f.independent) places = places.filter((p) => !p.brand);
      yield { type: "step", id: "osm", title: steps.osm, state: "done", count: `${places.length} found` };
    } catch (err) {
      if (signal.aborted) return;
      yield { type: "step", id: "osm", title: steps.osm, state: "error", note: "OpenStreetMap did not answer. Try again in a minute." };
    }
  }
  let reg: RegisterEntry[] = [];
  if (useRegister) {
    yield { type: "step", id: "register", title: steps.register, state: "live", note: "Asking data.colorado.gov" };
    try {
      reg = await newRegistrations(f, signal);
      yield { type: "step", id: "register", title: steps.register, state: "done", count: `${reg.length} new` };
    } catch {
      if (signal.aborted) return;
      yield { type: "step", id: "register", title: steps.register, state: "error", note: "The Colorado register did not answer." };
    }
  }

  // 2. Build candidates: merge register dates into OpenStreetMap places with the same name.
  const regByName = new Map(reg.map((r) => [norm(r.name), r]));
  const candidates: Candidate[] = [];
  for (const p of places) {
    const r = regByName.get(norm(p.name));
    if (r) regByName.delete(norm(p.name));
    const website = normalizeWebsite(p.website) ?? undefined;
    if (blocked(input.doNotContact, p.name, website)) continue;
    candidates.push({
      id: p.osmId, name: p.name, type: p.typeLabel, city: p.city ?? f.area.city, street: p.street, website, osmEmail: p.email, osmUrl: p.osmUrl,
      registerUrl: r?.sourceUrl, registeredOn: r?.formedOn, verified: website ? nameMatchesDomain(p.name, website) : true,
    });
  }
  const registerOnly: Candidate[] = [...regByName.values()].filter((r) => !blocked(input.doNotContact, r.name)).map((r) => ({
    id: `co/${r.entityId}`, name: r.name, type: f.types[0]?.label ?? "New business", city: r.city ?? f.area.city, street: r.street,
    registerUrl: r.sourceUrl, registeredOn: r.formedOn, verified: true,
  }));

  const today = pacificDay();
  const wantNoSite = f.signals.includes("noSite");
  const order = (c: Candidate) => (c.registeredOn ? 0 : 1) * 2 + (wantNoSite ? (c.website ? 1 : 0) : (c.website ? 0 : 1)) + (hash(c.id + today) % 1000) / 1000;
  candidates.sort((a, b) => order(a) - order(b));
  const regSlots = f.types.length ? Math.min(7, registerOnly.length) : config.searchSize;
  const picked = [...registerOnly.slice(0, regSlots), ...candidates].slice(0, config.searchSize);
  if (!picked.length) {
    yield { type: "leads", leads: [], total: 0, hiddenUnverified: 0 };
    yield { type: "notice", text: f.types.length ? "No matching businesses in this area. Try a nearby city or another kind of business." : "Name a kind of business, like bakeries or dentists, or ask for newly registered businesses." };
    return;
  }

  // 3. Website checks (one visit per site), with site history alongside.
  const withSite = picked.filter((c) => c.website);
  yield { type: "step", id: "sites", title: steps.sites, state: "live", count: `0 of ${withSite.length}` };
  yield { type: "step", id: "history", title: steps.history, state: "live", note: "About 24 sites a minute" };
  let doneSites = 0;
  let doneHistory = 0;
  const historyJob = pool(withSite, 2, async (c) => {
    c.history = await siteHistory(c.website!, signal);
    doneHistory++;
  });
  historyJob.catch(() => {}); // stopped searches end quietly
  const sitesJob = pool(withSite, 5, async (c) => {
    c.site = await checkWebsite(c.website!, signal);
    if (c.site.ok) c.verified = c.verified && nameMatchesDomain(c.name, c.site.finalUrl);
    doneSites++;
  });
  sitesJob.catch(() => {});
  while (true) {
    const finished = await Promise.race([sitesJob.then(() => true), sleep(1200, signal).then(() => false)]);
    if (finished) break;
    yield { type: "step", id: "sites", title: steps.sites, state: "live", count: `${doneSites} of ${withSite.length}` };
  }
  yield { type: "step", id: "sites", title: steps.sites, state: "done", count: `${withSite.length} sites` };

  // Show first results now, scored by code, while the slower checks finish.
  let leads = picked.map((c) => toLead(c, f, input.playbook));
  yield emitLeads(leads);

  // 4. PageSpeed for the top 10 only.
  const top = [...picked].filter((c) => c.site?.ok).sort((a, b) => scoreOf(b, f, input) - scoreOf(a, f, input)).slice(0, config.pagespeedTop);
  yield { type: "step", id: "speed", title: steps.speed, state: "live", count: `0 of ${top.length}` };
  let doneSpeed = 0;
  const speedJob = pool(top, 5, async (c) => { c.speed = await pageSpeed(c.site!.finalUrl, signal); doneSpeed++; });
  speedJob.catch(() => {});
  while (true) {
    const finished = await Promise.race([speedJob.then(() => true), sleep(2500, signal).then(() => false)]);
    yield { type: "step", id: "speed", title: steps.speed, state: finished ? "done" : "live", count: `${doneSpeed} of ${top.length}` };
    if (finished) break;
  }
  while (true) {
    const finished = await Promise.race([historyJob.then(() => true), sleep(2500, signal).then(() => false)]);
    yield { type: "step", id: "history", title: steps.history, state: finished ? "done" : "live", count: `${doneHistory} of ${withSite.length}` };
    if (finished) break;
  }
  leads = picked.map((c) => toLead(c, f, input.playbook));
  yield emitLeads(leads);

  // 5. One Gemini request ranks and explains all of them.
  const wait = input.ownGeminiKey ? 0 : geminiWaitSeconds();
  if (wait > 0) yield { type: "queue", seconds: wait };
  yield { type: "step", id: "score", title: steps.score, state: "live", count: "1 request", note: wait > 0 ? `Starting in ${wait} seconds` : "Writing the reasons" };
  try {
    const scored = await askGemini<GeminiScore[]>(scorePrompt(input.brief, leads, input.playbook), SCORE_SCHEMA, { ownKey: input.ownGeminiKey, signal });
    leads = applyGemini(leads, Array.isArray(scored) ? scored : []);
    yield { type: "step", id: "score", title: steps.score, state: "done", count: "1 request" };
  } catch (err) {
    if (signal.aborted) return;
    const reason = err instanceof GeminiUnavailable ? err.message : "Gemini did not answer";
    yield { type: "step", id: "score", title: "Scored by Signnlo's own checks", state: "done", note: `${reason}; scores come from the checks alone` };
  }
  yield emitLeads(leads);
}

function scoreOf(c: Candidate, f: Filters, input: SearchInput) {
  return codeScore(c, buildEvidence(c).signals, f, input.playbook);
}

function emitLeads(leads: Lead[]): SearchEvent {
  const sorted = [...leads].sort((a, b) => b.score - a.score);
  return { type: "leads", leads: sorted, total: sorted.length, hiddenUnverified: sorted.filter((l) => !l.verified).length };
}

async function* demoRun(f: Filters, steps: Record<string, string>, useRegister: boolean, signal: AbortSignal): AsyncGenerator<SearchEvent> {
  const pause = (ms: number) => sleep(ms, signal);
  yield { type: "notice", text: "Demo mode: these are made-up sample businesses. Add your keys to search live." };
  if (steps.osm) { yield { type: "step", id: "osm", title: steps.osm, state: "live" }; await pause(700); yield { type: "step", id: "osm", title: steps.osm, state: "done", count: "214 found" }; }
  if (useRegister) { yield { type: "step", id: "register", title: steps.register, state: "live" }; await pause(600); yield { type: "step", id: "register", title: steps.register, state: "done", count: "7 new" }; }
  for (let i = 4; i <= 20; i += 4) { yield { type: "step", id: "sites", title: steps.sites, state: "live", count: `${i} of 20` }; await pause(250); }
  yield { type: "step", id: "sites", title: steps.sites, state: "done", count: "20 sites" };
  const leads = demoLeads(f);
  yield emitLeads(leads.map((l) => ({ ...l, score: Math.max(5, l.score - 6) })));
  yield { type: "step", id: "history", title: steps.history, state: "live" }; await pause(500);
  yield { type: "step", id: "history", title: steps.history, state: "done", count: "20 sites" };
  yield { type: "step", id: "speed", title: steps.speed, state: "live" }; await pause(600);
  yield { type: "step", id: "speed", title: steps.speed, state: "done", count: "10 of 10" };
  yield { type: "step", id: "score", title: steps.score, state: "live", count: "1 request", note: "Writing the reasons" }; await pause(800);
  yield { type: "step", id: "score", title: steps.score, state: "done", count: "1 request" };
  yield emitLeads(leads);
}
