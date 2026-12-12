// Production storage on Supabase's free plan. The server uses the service key and always
// filters by the signed-in user's id; the browser never reads these tables directly.
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { config } from "../config";
import type { Repo } from "./index";
import type { Playbook, Profile, SavedLead, Scout, WebsiteCheck } from "../types";

let client: SupabaseClient | null = null;
export function admin() {
  client ??= createClient(config.supabaseUrl, config.supabaseServiceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  return client;
}

function must<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data;
}
const now = () => new Date().toISOString();

export function supabaseRepo(): Repo {
  const s = () => admin();
  return {
    async getProfile(id) { return must(await s().from("profiles").select("*").eq("id", id).maybeSingle()) as Profile | null; },
    async upsertProfile(p) { return must(await s().from("profiles").upsert(p).select("*").single()) as Profile; },
    async findProfileByCustomer(c) { return must(await s().from("profiles").select("*").eq("mollie_customer_id", c).maybeSingle()) as Profile | null; },

    async getPlaybook(u) { const r = must(await s().from("playbooks").select("data").eq("user_id", u).maybeSingle()) as { data: Playbook } | null; return r?.data ?? null; },
    async savePlaybook(u, pb) { must(await s().from("playbooks").upsert({ user_id: u, data: pb, updated_at: now() })); },

    async listScouts(u) { return must(await s().from("scouts").select("*").eq("user_id", u).order("created_at", { ascending: false })) as Scout[]; },
    async getScout(u, id) { return must(await s().from("scouts").select("*").eq("user_id", u).eq("id", id).maybeSingle()) as Scout | null; },
    async createScout(u, sc) { return must(await s().from("scouts").insert({ user_id: u, ...sc }).select("*").single()) as Scout; },
    async updateScout(u, id, sc) { must(await s().from("scouts").update(sc).eq("user_id", u).eq("id", id)); },
    async deleteScout(u, id) { must(await s().from("scouts").delete().eq("user_id", u).eq("id", id)); },

    async listLeads(u) { return must(await s().from("leads").select("*").eq("user_id", u).order("updated_at", { ascending: false })) as SavedLead[]; },
    async getLead(u, id) { return must(await s().from("leads").select("*").eq("user_id", u).eq("id", id).maybeSingle()) as SavedLead | null; },
    async saveLead(u, l) {
      let q = s().from("leads").select("*").eq("user_id", u).eq("name", l.name);
      q = l.website ? q.eq("website", l.website) : q.is("website", null);
      const existing = must(await q.maybeSingle()) as SavedLead | null;
      if (existing) return existing;
      return must(await s().from("leads").insert({ user_id: u, status: "saved", notes: l.notes ?? "", ...l }).select("*").single()) as SavedLead;
    },
    async updateLead(u, id, l) { must(await s().from("leads").update({ ...l, updated_at: now() }).eq("user_id", u).eq("id", id)); },
    async deleteLead(u, id) { must(await s().from("leads").delete().eq("user_id", u).eq("id", id)); },

    async listChecks(u) { return must(await s().from("checks").select("*").eq("user_id", u).gt("expires_at", now()).order("created_at", { ascending: false })) as WebsiteCheck[]; },
    async getCheckPublic(id) { return must(await s().from("checks").select("*").eq("id", id).gt("expires_at", now()).maybeSingle()) as WebsiteCheck | null; },
    async createCheck(c) { return must(await s().from("checks").insert(c).select("*").single()) as WebsiteCheck; },
    async recordOpen(id) { must(await s().rpc("record_check_open", { check_id: id })); },
    async checksThisMonth(u) {
      const start = new Date(); start.setUTCDate(1); start.setUTCHours(0, 0, 0, 0);
      const r = await s().from("checks").select("id", { count: "exact", head: true }).eq("user_id", u).gte("created_at", start.toISOString());
      if (r.error) throw new Error(r.error.message);
      return r.count ?? 0;
    },
    // No scheduled jobs: expired checks are removed whenever someone creates or lists checks.
    async purgeExpiredChecks() { must(await s().from("checks").delete().lt("expires_at", now())); },

    async listDnc(u) { return (must(await s().from("do_not_contact").select("value").eq("user_id", u)) as { value: string }[]).map((r) => r.value); },
    async addDnc(u, v) { must(await s().from("do_not_contact").upsert({ user_id: u, value: v })); },
    async removeDnc(u, v) { must(await s().from("do_not_contact").delete().eq("user_id", u).eq("value", v)); },

    async getUsage(u, day) {
      const r = must(await s().from("usage").select("searches,drafts").eq("user_id", u).eq("day", day).maybeSingle()) as { searches: number; drafts: number } | null;
      return r ?? { searches: 0, drafts: 0 };
    },
    async addUsage(u, day, field) {
      const r = must(await s().rpc("add_usage", { uid: u, d: day, field })) as { searches: number; drafts: number }[] | { searches: number; drafts: number };
      return Array.isArray(r) ? r[0] : r;
    },
  };
}
