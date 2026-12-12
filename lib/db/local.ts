// Demo storage in a local file (.data/db.json) so the app works before Supabase is set up.
// Not for production: Hostinger may reset files on each deploy.
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { join } from "node:path";
import { randomUUID, randomBytes } from "node:crypto";
import type { Repo, Usage } from "./index";
import type { Playbook, Profile, SavedLead, Scout, WebsiteCheck } from "../types";

interface Data {
  profiles: Profile[];
  playbooks: Record<string, Playbook>;
  scouts: Scout[];
  leads: SavedLead[];
  checks: WebsiteCheck[];
  dnc: Record<string, string[]>;
  usage: Record<string, Usage>;
}

const dir = join(process.cwd(), ".data");
const file = join(dir, "db.json");
const g = globalThis as unknown as { __signnloLocal?: Data };

function load(): Data {
  if (g.__signnloLocal) return g.__signnloLocal;
  let data: Data = { profiles: [], playbooks: {}, scouts: [], leads: [], checks: [], dnc: {}, usage: {} };
  if (existsSync(file)) { try { data = { ...data, ...JSON.parse(readFileSync(file, "utf8")) }; } catch { /* start fresh */ } }
  g.__signnloLocal = data;
  return data;
}
// If the server can't write files (some hosts don't allow it), keep the demo data in memory instead of failing.
function save() {
  try { mkdirSync(dir, { recursive: true }); writeFileSync(file, JSON.stringify(load(), null, 1)); } catch { /* memory only */ }
}
const now = () => new Date().toISOString();

export function localRepo(): Repo {
  return {
    async getProfile(id) { return load().profiles.find((p) => p.id === id) ?? null; },
    async upsertProfile(p) {
      const d = load();
      const i = d.profiles.findIndex((x) => x.id === p.id);
      const base: Profile = { id: p.id, email: "", name: "", plan: null, interval: null, status: "none", paid_until: null, mollie_customer_id: null, mollie_subscription_id: null, billing_state: null, billing_zip: null, confirmed_18: false, own_gemini_key: null, logo_url: null, won_total: 0 };
      const next = { ...base, ...(i >= 0 ? d.profiles[i] : {}), ...p };
      if (i >= 0) d.profiles[i] = next; else d.profiles.push(next);
      save();
      return next;
    },
    async findProfileByCustomer(c) { return load().profiles.find((p) => p.mollie_customer_id === c) ?? null; },

    async getPlaybook(u) { return load().playbooks[u] ?? null; },
    async savePlaybook(u, pb) { load().playbooks[u] = pb; save(); },

    async listScouts(u) { return load().scouts.filter((s) => s.user_id === u).sort((a, b) => (b.last_run_at ?? b.created_at).localeCompare(a.last_run_at ?? a.created_at)); },
    async getScout(u, id) { return load().scouts.find((s) => s.user_id === u && s.id === id) ?? null; },
    async createScout(u, s) { const sc: Scout = { id: randomUUID(), user_id: u, name: s.name, brief: s.brief, last_run_at: null, last_count: null, created_at: now() }; load().scouts.push(sc); save(); return sc; },
    async updateScout(u, id, s) { const sc = load().scouts.find((x) => x.user_id === u && x.id === id); if (sc) Object.assign(sc, s); save(); },
    async deleteScout(u, id) { const d = load(); d.scouts = d.scouts.filter((x) => !(x.user_id === u && x.id === id)); save(); },

    async listLeads(u) { return load().leads.filter((l) => l.user_id === u).sort((a, b) => b.updated_at.localeCompare(a.updated_at)); },
    async getLead(u, id) { return load().leads.find((l) => l.user_id === u && l.id === id) ?? null; },
    async saveLead(u, l) {
      const d = load();
      const existing = d.leads.find((x) => x.user_id === u && x.name === l.name && x.website === l.website);
      if (existing) return existing;
      const lead: SavedLead = { id: randomUUID(), user_id: u, status: "saved", notes: l.notes ?? "", value: null, created_at: now(), updated_at: now(), ...l };
      d.leads.push(lead); save(); return lead;
    },
    async updateLead(u, id, l) { const x = load().leads.find((y) => y.user_id === u && y.id === id); if (x) Object.assign(x, l, { updated_at: now() }); save(); },
    async deleteLead(u, id) { const d = load(); d.leads = d.leads.filter((x) => !(x.user_id === u && x.id === id)); save(); },

    async listChecks(u) { return load().checks.filter((c) => c.user_id === u && c.expires_at > now()).sort((a, b) => b.created_at.localeCompare(a.created_at)); },
    async getCheckPublic(id) { const c = load().checks.find((x) => x.id === id); return c && c.expires_at > now() ? c : null; },
    async createCheck(c) { const ck: WebsiteCheck = { ...c, opens: 0, last_opened_at: null, created_at: now() }; load().checks.push(ck); save(); return ck; },
    async recordOpen(id) { const c = load().checks.find((x) => x.id === id); if (c) { c.opens++; c.last_opened_at = now(); save(); } },
    async checksThisMonth(u) { const m = now().slice(0, 7); return load().checks.filter((c) => c.user_id === u && c.created_at.startsWith(m)).length; },
    async purgeExpiredChecks() { const d = load(); const before = d.checks.length; d.checks = d.checks.filter((c) => c.expires_at > now()); if (d.checks.length !== before) save(); },

    async listDnc(u) { return load().dnc[u] ?? []; },
    async addDnc(u, v) { const d = load(); d.dnc[u] = [...new Set([...(d.dnc[u] ?? []), v])]; save(); },
    async removeDnc(u, v) { const d = load(); d.dnc[u] = (d.dnc[u] ?? []).filter((x) => x !== v); save(); },

    async getUsage(u, day) { return load().usage[`${u}|${day}`] ?? { searches: 0, drafts: 0 }; },
    async addUsage(u, day, field) { const d = load(); const k = `${u}|${day}`; const cur = d.usage[k] ?? { searches: 0, drafts: 0 }; cur[field]++; d.usage[k] = cur; save(); return cur; },
  };
}

export const newCheckId = () => randomBytes(9).toString("base64url");
