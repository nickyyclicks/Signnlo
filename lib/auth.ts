// Who is signed in, their plan and what's left today.
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { config, hasSupabase, isDemo } from "./config";
import { db } from "./db";
import { PLANS, type Plan } from "./plans";
import { pacificDay } from "./time";
import type { Profile } from "./types";

export const DEMO_USER = { id: "00000000-0000-4000-8000-000000000000", email: "demo@signnlo.example" };

export async function supabaseServer() {
  const store = await cookies();
  return createServerClient(config.supabaseUrl, config.supabaseAnonKey, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => { try { list.forEach(({ name, value, options }) => store.set(name, value, options)); } catch { /* read-only in pages */ } },
    },
  });
}

export async function currentUser(): Promise<{ id: string; email: string } | null> {
  if (!hasSupabase()) {
    const existing = await db.getProfile(DEMO_USER.id);
    if (!existing) await db.upsertProfile({ id: DEMO_USER.id, email: DEMO_USER.email, name: "Demo Agency", plan: "pro", interval: "month", status: "active", confirmed_18: true });
    return DEMO_USER;
  }
  const sb = await supabaseServer();
  const { data } = await sb.auth.getUser();
  return data.user ? { id: data.user.id, email: data.user.email ?? "" } : null;
}

export interface Account {
  user: { id: string; email: string };
  profile: Profile;
  plan: Plan | null;
  active: boolean;
  searchesLeft: number;
  draftsLeft: number;
  demo: boolean;
}

export function isActive(p: Profile) {
  if (!hasSupabase()) return true;
  if (!p.plan) return false;
  if (p.status === "active" || p.status === "past_due") return true;
  // Canceled: keep access until the end of the period already paid for.
  return p.status === "canceled" && Boolean(p.paid_until && p.paid_until > new Date().toISOString());
}

export async function account(): Promise<Account | null> {
  const user = await currentUser();
  if (!user) return null;
  const profile = (await db.getProfile(user.id)) ?? (await db.upsertProfile({ id: user.id, email: user.email }));
  const plan = profile.plan ? PLANS[profile.plan] : null;
  const usage = await db.getUsage(user.id, pacificDay());
  const own = Boolean(plan?.ownGeminiKey && profile.own_gemini_key);
  return {
    user, profile, plan, active: isActive(profile),
    searchesLeft: plan ? Math.max(0, (own ? plan.searchesPerDay * 4 : plan.searchesPerDay) - usage.searches) : 0,
    draftsLeft: plan ? Math.max(0, (own ? plan.draftsPerDay * 4 : plan.draftsPerDay) - usage.drafts) : 0,
    demo: isDemo(),
  };
}

export function initials(name: string, fallback = "") {
  const parts = (name || fallback).replace(/@.*/, "").split(/[\s._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "S") + (parts[1]?.[0] ?? "")).toUpperCase();
}
