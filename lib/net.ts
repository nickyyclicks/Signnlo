// Polite, safe fetching of public web pages.
// - Only http/https on normal ports, never private or internal addresses (blocks SSRF).
// - Identifies Signnlo in the user agent.
// - Short timeouts and a size cap.
import { lookup } from "node:dns/promises";
import { isIP } from "node:net";
import { config } from "./config";

function isPrivateIp(ip: string): boolean {
  if (isIP(ip) === 6) {
    const v = ip.toLowerCase();
    if (v === "::1" || v === "::" || v.startsWith("fc") || v.startsWith("fd") || v.startsWith("fe80")) return true;
    const m = v.match(/::ffff:(\d+\.\d+\.\d+\.\d+)$/);
    return m ? isPrivateIp(m[1]) : false;
  }
  const [a, b] = ip.split(".").map(Number);
  return a === 10 || a === 127 || a === 0 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224;
}

export async function assertPublicUrl(raw: string): Promise<URL> {
  const url = new URL(raw);
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new Error("Only web addresses can be checked");
  if (url.port && url.port !== "80" && url.port !== "443") throw new Error("Unusual port");
  if (url.username || url.password) throw new Error("Address with a password");
  const host = url.hostname;
  if (host === "localhost" || host.endsWith(".local") || host.endsWith(".internal")) throw new Error("Not a public address");
  const addrs = isIP(host) ? [{ address: host }] : await lookup(host, { all: true });
  if (!addrs.length || addrs.some((a) => isPrivateIp(a.address))) throw new Error("Not a public address");
  return url;
}

export function normalizeWebsite(input: string | undefined | null): string | null {
  if (!input) return null;
  let s = input.trim().split(/[\s;,]+/)[0];
  if (!s) return null;
  if (!/^https?:\/\//i.test(s)) s = `http://${s}`;
  try {
    const u = new URL(s);
    if (!u.hostname.includes(".")) return null;
    return u.toString();
  } catch { return null; }
}

export interface Fetched { url: string; status: number; html: string; bytes: number; ms: number; https: boolean; contentType: string }

/** Fetch a public page, following up to 4 redirects and checking every hop. */
export async function fetchPage(raw: string, opts: { timeoutMs?: number; maxBytes?: number; signal?: AbortSignal } = {}): Promise<Fetched> {
  const timeoutMs = opts.timeoutMs ?? 9000;
  const maxBytes = opts.maxBytes ?? 1_500_000;
  const started = Date.now();
  let url = (await assertPublicUrl(raw)).toString();
  for (let hop = 0; hop < 5; hop++) {
    const ctrl = AbortSignal.timeout(timeoutMs);
    const signal = opts.signal ? AbortSignal.any([ctrl, opts.signal]) : ctrl;
    const res = await fetch(url, {
      redirect: "manual",
      signal,
      headers: { "user-agent": config.userAgent, accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5", "accept-language": "en-US,en;q=0.8" },
    });
    if (res.status >= 300 && res.status < 400 && res.headers.get("location")) {
      url = (await assertPublicUrl(new URL(res.headers.get("location")!, url).toString())).toString();
      continue;
    }
    const reader = res.body?.getReader();
    const chunks: Uint8Array[] = [];
    let bytes = 0;
    if (reader) {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        bytes += value.byteLength;
        if (bytes > maxBytes) { await reader.cancel(); break; }
        chunks.push(value);
      }
    }
    const html = new TextDecoder("utf-8", { fatal: false }).decode(Buffer.concat(chunks));
    return { url, status: res.status, html, bytes, ms: Date.now() - started, https: url.startsWith("https:"), contentType: res.headers.get("content-type") ?? "" };
  }
  throw new Error("Too many redirects");
}

/** JSON from a public API (Overpass, Socrata, Wayback, PageSpeed, Gemini...). */
export async function fetchJson<T>(url: string, init: RequestInit & { timeoutMs?: number } = {}): Promise<T> {
  const { timeoutMs = 20000, signal, ...rest } = init;
  const t = AbortSignal.timeout(timeoutMs);
  const res = await fetch(url, { ...rest, signal: signal ? AbortSignal.any([t, signal]) : t, headers: { "user-agent": config.userAgent, ...(rest.headers ?? {}) } });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    const err = new Error(`${new URL(url).hostname} answered ${res.status}`) as Error & { status?: number; body?: string };
    err.status = res.status;
    err.body = body.slice(0, 500);
    throw err;
  }
  return res.json() as Promise<T>;
}
