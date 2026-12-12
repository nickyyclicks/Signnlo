// OpenStreetMap businesses through a public Overpass server that allows commercial use.
// Show "© OpenStreetMap contributors" wherever these results appear.
import { config } from "../config";
import type { Filters } from "../types";
import { spacer } from "../limiter";

export interface OsmPlace {
  osmId: string;
  osmUrl: string;
  name: string;
  typeLabel: string;
  website?: string;
  email?: string;
  street?: string;
  city?: string;
  state?: string;
  postcode?: string;
  brand: boolean;
  lat?: number;
  lon?: number;
}

function tagFilter(tag: string) {
  const [k, v] = tag.split("=");
  return `["${k}"="${v}"]`;
}

export function buildQuery(f: Filters, mode: "body" | "count") {
  const [s, w, n, e] = f.area.bbox;
  const bbox = `(${s},${w},${n},${e})`;
  const parts = f.types.flatMap((t) => t.tags.map((tag) => `nwr${tagFilter(tag)}["name"]${bbox};`));
  const out = mode === "count" ? "out count;" : "out center tags 400;";
  return `[out:json][timeout:25];(${parts.join("")});${out}`;
}

async function post<T>(query: string, signal?: AbortSignal): Promise<T> {
  let lastErr: unknown;
  for (const url of config.overpassUrls) {
    await spacer(`overpass:${url}`, 30).take(signal); // keep queries small and spaced out
    try {
      const t = AbortSignal.timeout(30000);
      const res = await fetch(url, {
        method: "POST",
        body: new URLSearchParams({ data: query }),
        headers: { "user-agent": config.userAgent, "content-type": "application/x-www-form-urlencoded" },
        signal: signal ? AbortSignal.any([t, signal]) : t,
      });
      if (!res.ok) throw new Error(`Overpass answered ${res.status}`);
      return (await res.json()) as T;
    } catch (err) {
      if (signal?.aborted) throw err;
      lastErr = err; // one retry on the backup server
    }
  }
  throw lastErr ?? new Error("No Overpass server answered");
}

interface OsmElement { type: string; id: number; lat?: number; lon?: number; center?: { lat: number; lon: number }; tags?: Record<string, string> }

export async function findPlaces(f: Filters, signal?: AbortSignal): Promise<OsmPlace[]> {
  if (!f.types.length) return [];
  const data = await post<{ elements: OsmElement[] }>(buildQuery(f, "body"), signal);
  const seen = new Set<string>();
  const places: OsmPlace[] = [];
  for (const el of data.elements ?? []) {
    const t = el.tags ?? {};
    if (!t.name) continue;
    const key = `${t.name.toLowerCase()}|${(t["addr:street"] ?? "").toLowerCase()}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const typeLabel = f.types.find((ty) => ty.tags.some((tag) => { const [k, v] = tag.split("="); return t[k] === v; }))?.label ?? f.types[0].label;
    places.push({
      osmId: `${el.type}/${el.id}`,
      osmUrl: `https://www.openstreetmap.org/${el.type}/${el.id}`,
      name: t.name,
      typeLabel,
      website: t.website || t["contact:website"] || t.url || undefined,
      email: t.email || t["contact:email"] || undefined,
      street: t["addr:housenumber"] && t["addr:street"] ? `${t["addr:housenumber"]} ${t["addr:street"]}` : t["addr:street"],
      city: t["addr:city"],
      state: t["addr:state"],
      postcode: t["addr:postcode"],
      brand: Boolean(t.brand || t["brand:wikidata"] || t["operator:wikidata"]),
      lat: el.lat ?? el.center?.lat,
      lon: el.lon ?? el.center?.lon,
    });
  }
  return places;
}

export async function countPlaces(f: Filters, signal?: AbortSignal): Promise<number> {
  if (!f.types.length) return 0;
  const data = await post<{ elements: { tags?: { total?: string } }[] }>(buildQuery(f, "count"), signal);
  return Number(data.elements?.[0]?.tags?.total ?? 0);
}
