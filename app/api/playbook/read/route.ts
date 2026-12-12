// POST /api/playbook/read — reads the agency's own website live and fills in the Playbook.
import { requireAccount, json, fail } from "@/lib/api";
import { db } from "@/lib/db";
import { emptyPlaybook } from "@/lib/playbook";
import { readAgencySite } from "@/lib/readsite";
import { normalizeWebsite } from "@/lib/net";
import { isDemo } from "@/lib/config";

export const runtime = "nodejs";
export const maxDuration = 60;

export async function POST(req: Request) {
  const a = await requireAccount({ paid: false });
  if (a instanceof Response) return a;
  const b = (await req.json().catch(() => ({}))) as { website?: string };
  const website = normalizeWebsite(b.website);
  if (!website) return fail("Type your agency's website, like riverastudio.co.");
  const pb = (await db.getPlaybook(a.user.id)) ?? emptyPlaybook(website);
  pb.website = website;
  if (isDemo()) {
    Object.assign(pb, {
      agencyName: pb.agencyName || "Rivera Studio", person: pb.person || "Maya Rivera", city: "Denver",
      summary: "Rivera Studio builds fast, simple websites and brand refreshes for food and wellness businesses in Denver.",
      services: ["Website design", "Website speed fixes", "Branding and logos", "Online ordering setup"], prices: "$2,500 to $6,000",
      idealClients: ["Bakeries", "Cafés", "Yoga and pilates"], bestClients: ["Cherry Creek Yoga", "Platte St. Cycles", "Tennyson Tea House"], factsRead: 64,
    });
    await db.savePlaybook(a.user.id, pb);
    return json({ playbook: pb, pages: [website], demo: true });
  }
  try {
    const r = await readAgencySite(website);
    const p = r.partial;
    pb.agencyName = p.agencyName || pb.agencyName;
    pb.city = p.city || pb.city;
    pb.summary = p.summary || pb.summary;
    pb.prices = p.prices || pb.prices;
    if (p.voice === "formal" || p.voice === "friendly") pb.voice = p.voice;
    for (const k of ["services", "idealClients", "bestClients", "proof"] as const) if (p[k]?.length) pb[k] = [...new Set([...(pb[k] as string[]), ...(p[k] as string[])])].slice(0, 20);
    pb.factsRead = r.facts;
    await db.savePlaybook(a.user.id, pb);
    return json({ playbook: pb, pages: r.pages });
  } catch (err) {
    return fail(err instanceof Error && /robots/.test(err.message) ? err.message : "We couldn't open that website. Check the address, or fill in your Playbook by hand.");
  }
}
