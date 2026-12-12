// POST /api/parse — shows how a brief was read, and how big the search will be. Code only, no AI.
import { requireAccount, json, fail } from "@/lib/api";
import { parseBrief, chipsFor } from "@/lib/brief";
import { countPlaces } from "@/lib/sources/overpass";
import { isDemo, config } from "@/lib/config";
import type { Filters } from "@/lib/types";

export const runtime = "nodejs";

export async function POST(req: Request) {
  const a = await requireAccount({ paid: false });
  if (a instanceof Response) return a;
  const body = (await req.json().catch(() => ({}))) as { brief?: string; filters?: Filters; count?: boolean };
  const brief = (body.brief ?? "").trim().slice(0, 500);
  if (!brief && !body.filters) return fail("Describe the clients you want first.");
  const filters = body.filters ?? parseBrief(brief);
  filters.chips = chipsFor(filters);
  let matches: number | null = null;
  if (body.count) {
    if (isDemo()) matches = 214;
    else try { matches = filters.types.length ? await countPlaces(filters, req.signal) : null; } catch { matches = null; }
  }
  return json({ filters, matches, checks: config.searchSize, searchesLeft: a.searchesLeft });
}
