"use client";
// Browser-side helpers. Search results live only in this browser tab (sessionStorage):
// close the tab and they're gone, unless you save a lead.
import type { Filters, Lead } from "./types";

export interface StoredSearch {
  key: string;
  scoutId?: string;
  scoutName: string;
  brief: string;
  filters: Filters | null;
  leads: Lead[];
  steps: StepState[];
  at: string;
  notice?: string;
}
export interface StepState { id: string; title: string; state: "wait" | "live" | "done" | "error"; count?: string; note?: string }

export function searchKey(scoutId?: string) { return `signnlo:search:${scoutId ?? "adhoc"}`; }

export function loadSearch(key: string): StoredSearch | null {
  try { const raw = sessionStorage.getItem(key); return raw ? (JSON.parse(raw) as StoredSearch) : null; } catch { return null; }
}
export function lastSearch(): StoredSearch | null {
  try { const k = sessionStorage.getItem("signnlo:last"); return k ? loadSearch(k) : null; } catch { return null; }
}
export function storeSearch(s: StoredSearch) {
  try {
    // Phone screenshots are large; keep them only for the top results.
    const leads = s.leads.map((l, i) => (i < 5 ? l : { ...l, screenshot: undefined }));
    sessionStorage.setItem(s.key, JSON.stringify({ ...s, leads }));
    sessionStorage.setItem("signnlo:last", s.key);
  } catch {
    try { sessionStorage.setItem(s.key, JSON.stringify({ ...s, leads: s.leads.map((l) => ({ ...l, screenshot: undefined })) })); } catch { /* storage full */ }
  }
}

export async function api<T = Record<string, unknown>>(url: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const res = await fetch(url, {
    method: init.method ?? (init.body ? "POST" : "GET"),
    headers: init.body ? { "content-type": "application/json" } : undefined,
    body: init.body ? JSON.stringify(init.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { error?: string }).error ?? "Something went wrong. Please try again.");
  return data as T;
}

export function linkedInFor(lead: Pick<Lead, "linkedin" | "name" | "city">) {
  // Links only: Signnlo never opens, reads or logs in to LinkedIn itself.
  return lead.linkedin ?? `https://www.linkedin.com/search/results/companies/?keywords=${encodeURIComponent(`${lead.name} ${lead.city}`)}`;
}

export function hostOf(url?: string | null) {
  if (!url) return "";
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch { return url; }
}
export function initialsOf(name: string) {
  const w = name.replace(/[^\p{L}\p{N}\s&]/gu, "").split(/\s+/).filter((x) => x && x !== "&");
  return ((w[0]?.[0] ?? "") + (w[1]?.[0] ?? "")).toUpperCase();
}
export function timeOf(iso: string) {
  return new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }).toLowerCase();
}
