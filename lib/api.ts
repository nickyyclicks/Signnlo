// Small helpers for server routes.
import { NextResponse } from "next/server";
import { account, type Account } from "./auth";
import { BLOCKED_COUNTRIES } from "./mollie";

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status });
export const fail = (message: string, status = 400) => NextResponse.json({ error: message }, { status });

/** Signed in and on a paid plan. */
export async function requireAccount(opts: { paid?: boolean } = { paid: true }): Promise<Account | NextResponse> {
  const a = await account();
  if (!a) return fail("Please sign in again.", 401);
  if (opts.paid !== false && !a.active) return fail("Pick a plan to start searching.", 402);
  return a;
}

/** Country from the hosting proxy, if it sends one. Used to block sign-ups from the EEA, Switzerland and the UK. */
export function blockedRegion(req: Request) {
  const c = (req.headers.get("cf-ipcountry") || req.headers.get("x-vercel-ip-country") || req.headers.get("x-country-code") || "").toUpperCase();
  return c && BLOCKED_COUNTRIES.has(c);
}
