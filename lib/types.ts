import type { PlanId, Interval } from "./plans";

export type SignalKey = "new" | "slow" | "stale" | "basics" | "noSite" | "tech" | "hire";

/** One checked fact, always with the place it came from and when it was checked. */
export interface Fact {
  key: string;
  text: string;
  source: string; // URL
  checkedAt: string; // ISO time
}

export interface Signal {
  key: SignalKey;
  label: string;
  detail: string;
  source: string;
}

export interface TimelineItem {
  when: string; // ISO date
  what: string;
  source: string;
  sourceLabel: string;
  kind: "past" | "change" | "now";
}

/** A business found in a live search. Lives only in the browser tab unless saved. */
export interface Lead {
  id: string; // stable within one search
  name: string;
  type: string;
  city: string;
  state: string;
  address?: string;
  website?: string;
  email?: string; // only when the company publishes it on its own site
  linkedin?: string; // the company's own LinkedIn link, if its site has one
  socials: { instagram?: string; facebook?: string; yelp?: string };
  osmUrl?: string;
  registerUrl?: string;
  registeredOn?: string;
  verified: boolean;
  score: number;
  why: string;
  reasons: { text: string; source: string }[];
  signals: Signal[];
  facts: Fact[];
  timeline: TimelineItem[];
  scoredBy: "gemini" | "code";
  checkedAt: string;
  screenshot?: string; // data URL from PageSpeed, kept only for checks
  demo?: boolean;
}

export interface Filters {
  types: { label: string; tags: string[]; keywords: string[] }[];
  area: { label: string; bbox: [number, number, number, number]; city: string };
  independent: boolean;
  signals: SignalKey[];
  newWithinDays?: number;
  mobileOverSeconds?: number;
  chips: string[];
}

export type LeadStatus = "saved" | "contacted" | "meeting" | "won" | "lost";

export interface SavedLead {
  id: string;
  user_id: string;
  name: string;
  website: string | null;
  city: string | null;
  type: string | null;
  status: LeadStatus;
  notes: string;
  value: number | null;
  score: number | null;
  why: string | null;
  created_at: string;
  updated_at: string;
}

export interface Scout {
  id: string;
  user_id: string;
  name: string;
  brief: string;
  last_run_at: string | null;
  last_count: number | null;
  created_at: string;
}

export interface CheckNote { title: string; text: string; x: number; y: number; reply?: string; resolved?: boolean }

export interface WebsiteCheck {
  id: string;
  user_id: string;
  business: string;
  website: string;
  notes: CheckNote[];
  screenshot: string | null;
  tested_at: string;
  agency_name: string;
  agency_person: string;
  agency_line: string;
  agency_email: string;
  opens: number;
  last_opened_at: string | null;
  created_at: string;
  expires_at: string;
}

export interface Playbook {
  website: string;
  agencyName: string;
  person: string;
  city: string;
  summary: string;
  services: string[];
  prices: string;
  idealClients: string[];
  bestClients: string[];
  signals: SignalKey[];
  voice: "friendly" | "formal";
  voiceNotes: string;
  market: string;
  competitors: string[];
  proof: string[];
  likes: string[]; // learned from thumbs up: business types and signals, never company data
  dislikes: string[];
  factsRead: number;
  answered: string[];
}

export interface Profile {
  id: string;
  email: string;
  name: string;
  plan: PlanId | null;
  interval: Interval | null;
  status: "none" | "pending" | "active" | "canceled" | "past_due";
  paid_until: string | null;
  mollie_customer_id: string | null;
  mollie_subscription_id: string | null;
  billing_state: string | null;
  billing_zip: string | null;
  confirmed_18: boolean;
  own_gemini_key: string | null;
  logo_url: string | null;
  won_total: number;
}

export type SearchEvent =
  | { type: "step"; id: string; title: string; state: "wait" | "live" | "done" | "error"; count?: string; note?: string }
  | { type: "queue"; seconds: number }
  | { type: "filters"; filters: Filters }
  | { type: "leads"; leads: Lead[]; total: number; hiddenUnverified: number }
  | { type: "notice"; text: string }
  | { type: "error"; message: string }
  | { type: "done"; searchesLeft: number; at: string };
