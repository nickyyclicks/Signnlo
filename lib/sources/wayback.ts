// Wayback Machine CDX API: when a site first appeared and when its content last changed.
// One request per business; the servers allow roughly 24 a minute.
import { fetchJson } from "../net";
import { spacer } from "../limiter";

export interface SiteHistory { firstSeen: string | null; lastChange: string | null; snapshots: number; firstUrl: string | null; lastUrl: string | null }

const toIso = (ts: string) => `${ts.slice(0, 4)}-${ts.slice(4, 6)}-${ts.slice(6, 8)}`;

export async function siteHistory(siteUrl: string, signal?: AbortSignal): Promise<SiteHistory | null> {
  const host = new URL(siteUrl).hostname.replace(/^www\./, "");
  await spacer("wayback", 24).take(signal);
  const url = `https://web.archive.org/cdx/search/cdx?url=${encodeURIComponent(host)}&output=json&fl=timestamp,digest&filter=statuscode:200&collapse=digest&limit=3000`;
  try {
    const rows = await fetchJson<string[][]>(url, { signal, timeoutMs: 20000 });
    const data = rows.slice(1); // first row is the header
    if (!data.length) return { firstSeen: null, lastChange: null, snapshots: 0, firstUrl: null, lastUrl: null };
    const first = data[0][0];
    const last = data[data.length - 1][0];
    return {
      firstSeen: toIso(first), lastChange: toIso(last), snapshots: data.length,
      firstUrl: `https://web.archive.org/web/${first}/${host}`, lastUrl: `https://web.archive.org/web/${last}/${host}`,
    };
  } catch (err) {
    if (signal?.aborted) throw err;
    return null;
  }
}
