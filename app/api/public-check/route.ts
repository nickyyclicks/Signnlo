// POST /api/public-check — the free website check on the homepage. Code only: no account, no Gemini.
import { json, fail } from "@/lib/api";
import { checkWebsite } from "@/lib/sources/website";
import { pageSpeed } from "@/lib/sources/pagespeed";
import { notesFor } from "@/lib/checknotes";
import { normalizeWebsite } from "@/lib/net";

export const runtime = "nodejs";
export const maxDuration = 90;

const hits = new Map<string, number[]>();

export async function POST(req: Request) {
  const ip = (req.headers.get("x-forwarded-for") ?? "").split(",")[0].trim() || "anon";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < 3600_000);
  if (recent.length >= 5) return fail("That's 5 free checks this hour. Try again later, or start a plan for more.", 429);
  hits.set(ip, [...recent, now]);
  if (hits.size > 5000) hits.clear();

  const b = (await req.json().catch(() => ({}))) as { url?: string };
  const url = normalizeWebsite(b.url);
  if (!url) return fail("Type a website address, like larkspurbakery.com.");
  const [site, speed] = await Promise.all([checkWebsite(url), pageSpeed(url)]);
  if (!site.ok) return fail(`We couldn't open that site: ${site.error?.toLowerCase()}.`);
  return json({
    url: site.finalUrl,
    https: site.https, title: site.title, titleIsGeneric: site.titleIsGeneric, mobileLayout: site.hasViewport,
    booking: site.booking, ordering: site.ordering, pdfMenu: Boolean(site.pdfMenu),
    speed: speed ? { seconds: speed.lcpSeconds, score: speed.performance, report: speed.reportUrl } : null,
    notes: notesFor(site, speed).map(({ title, text }) => ({ title, text })),
    checkedAt: site.checkedAt,
  });
}
