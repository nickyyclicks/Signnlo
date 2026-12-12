// Colorado Secretary of State business register, open data on data.colorado.gov (Socrata API).
// Public domain. Asked live; nothing is copied into a database.
import { config } from "../config";
import type { Filters } from "../types";
import { fetchJson } from "../net";

export interface RegisterEntry {
  entityId: string;
  name: string;
  formedOn: string; // ISO date
  entityType?: string;
  status?: string;
  street?: string;
  city?: string;
  zip?: string;
  sourceUrl: string;
}

const AREA_CITIES: Record<string, string[]> = {
  Denver: ["DENVER", "GLENDALE", "WHEAT RIDGE", "EDGEWATER", "CENTENNIAL", "ENGLEWOOD", "AURORA", "LAKEWOOD"],
  "Colorado Springs": ["COLORADO SPRINGS", "MANITOU SPRINGS", "FOUNTAIN", "MONUMENT"],
  Boulder: ["BOULDER", "LOUISVILLE", "LAFAYETTE", "SUPERIOR"],
  "Fort Collins": ["FORT COLLINS", "TIMNATH", "WELLINGTON"],
  Aurora: ["AURORA"],
  Lakewood: ["LAKEWOOD"],
  Arvada: ["ARVADA", "WESTMINSTER"],
  Littleton: ["LITTLETON", "ENGLEWOOD"],
  Longmont: ["LONGMONT"],
  Loveland: ["LOVELAND"],
  Greeley: ["GREELEY", "EVANS"],
  Golden: ["GOLDEN"],
  Pueblo: ["PUEBLO"],
  "Castle Rock": ["CASTLE ROCK"],
};

const q = (s: string) => `'${s.replace(/'/g, "''")}'`;

export function registerQueryUrl(f: Filters, limit = 50) {
  const days = f.newWithinDays ?? 90;
  const since = new Date(Date.now() - days * 86400_000).toISOString().slice(0, 10);
  const cities = AREA_CITIES[f.area.city] ?? [f.area.city.toUpperCase()];
  const where = [
    `entityformdate >= ${q(since + "T00:00:00")}`,
    `upper(principalcity) in (${cities.map(q).join(",")})`,
    `upper(principalstate) = 'CO'`,
  ];
  const kws = f.types.flatMap((t) => t.keywords).slice(0, 12);
  if (kws.length) where.push(`(${kws.map((k) => `upper(entityname) like ${q(`%${k.toUpperCase()}%`)}`).join(" OR ")})`);
  const params = new URLSearchParams({
    $select: "entityid,entityname,entityformdate,entitytype,entitystatus,principaladdress1,principalcity,principalzipcode",
    $where: where.join(" AND "),
    $order: "entityformdate DESC",
    $limit: String(limit),
  });
  return `${config.coloradoDataset}?${params}`;
}

interface Row { entityid?: string; entityname?: string; entityformdate?: string; entitytype?: string; entitystatus?: string; principaladdress1?: string; principalcity?: string; principalzipcode?: string }

export async function newRegistrations(f: Filters, signal?: AbortSignal): Promise<RegisterEntry[]> {
  const headers: Record<string, string> = {};
  if (config.socrataToken) headers["X-App-Token"] = config.socrataToken;
  const rows = await fetchJson<Row[]>(registerQueryUrl(f), { headers, signal, timeoutMs: 20000 });
  return rows
    .filter((r) => r.entityname && r.entityformdate && !/dissolved|withdrawn|revoked/i.test(r.entitystatus ?? ""))
    .filter((r) => !/trade ?name/i.test(r.entitytype ?? ""))
    .map((r) => ({
      entityId: r.entityid ?? "",
      name: titleCase(r.entityname!),
      formedOn: r.entityformdate!.slice(0, 10),
      entityType: r.entitytype,
      status: r.entitystatus,
      street: r.principaladdress1 ? titleCase(r.principaladdress1) : undefined,
      city: r.principalcity ? titleCase(r.principalcity) : undefined,
      zip: r.principalzipcode,
      sourceUrl: `${config.coloradoDataset}?entityid=${encodeURIComponent(r.entityid ?? "")}`,
    }));
}

function titleCase(s: string) {
  return s.toLowerCase().replace(/\b([a-z])/g, (c) => c.toUpperCase()).replace(/\b(Llc|Inc|Pllc|Lp|Llp)\b/g, (m) => m.toUpperCase());
}
