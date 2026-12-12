// Storage for the few things Signnlo keeps: accounts, Playbooks, saved scouts, saved leads,
// website checks (30 days), the do-not-contact list and daily search counts. Never search results.
import { hasSupabase } from "../config";
import type { Playbook, Profile, SavedLead, Scout, WebsiteCheck, LeadStatus } from "../types";
import { localRepo } from "./local";
import { supabaseRepo } from "./supabase";

export interface Usage { searches: number; drafts: number }

export interface Repo {
  getProfile(userId: string): Promise<Profile | null>;
  upsertProfile(p: Partial<Profile> & { id: string }): Promise<Profile>;
  findProfileByCustomer(customerId: string): Promise<Profile | null>;

  getPlaybook(userId: string): Promise<Playbook | null>;
  savePlaybook(userId: string, pb: Playbook): Promise<void>;

  listScouts(userId: string): Promise<Scout[]>;
  getScout(userId: string, id: string): Promise<Scout | null>;
  createScout(userId: string, s: { name: string; brief: string }): Promise<Scout>;
  updateScout(userId: string, id: string, s: Partial<Pick<Scout, "name" | "brief" | "last_run_at" | "last_count">>): Promise<void>;
  deleteScout(userId: string, id: string): Promise<void>;

  listLeads(userId: string): Promise<SavedLead[]>;
  getLead(userId: string, id: string): Promise<SavedLead | null>;
  saveLead(userId: string, l: Pick<SavedLead, "name" | "website" | "city" | "type" | "score" | "why"> & { notes?: string }): Promise<SavedLead>;
  updateLead(userId: string, id: string, l: Partial<{ status: LeadStatus; notes: string; value: number | null }>): Promise<void>;
  deleteLead(userId: string, id: string): Promise<void>;

  listChecks(userId: string): Promise<WebsiteCheck[]>;
  getCheckPublic(id: string): Promise<WebsiteCheck | null>;
  createCheck(c: Omit<WebsiteCheck, "opens" | "last_opened_at" | "created_at">): Promise<WebsiteCheck>;
  recordOpen(id: string): Promise<void>;
  checksThisMonth(userId: string): Promise<number>;
  purgeExpiredChecks(): Promise<void>;

  listDnc(userId: string): Promise<string[]>;
  addDnc(userId: string, value: string): Promise<void>;
  removeDnc(userId: string, value: string): Promise<void>;

  getUsage(userId: string, day: string): Promise<Usage>;
  addUsage(userId: string, day: string, field: keyof Usage): Promise<Usage>;
}

export const db: Repo = hasSupabase() ? supabaseRepo() : localRepo();
