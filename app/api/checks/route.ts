// GET /api/checks — your checks. POST /api/checks — make a shareable website check for one lead.
import { requireAccount, json, fail } from "@/lib/api";
import { db } from "@/lib/db";
import { newCheckId } from "@/lib/db/local";
import { checkWebsite } from "@/lib/sources/website";
import { pageSpeed } from "@/lib/sources/pagespeed";
import { notesFor } from "@/lib/checknotes";
import { normalizeWebsite } from "@/lib/net";
import { config, isDemo } from "@/lib/config";

export const runtime = "nodejs";
export const maxDuration = 90;

export async function GET() {
  const a = await requireAccount();
  if (a instanceof Response) return a;
  await db.purgeExpiredChecks();
  return json({ checks: (await db.listChecks(a.user.id)).map(({ screenshot, ...c }) => c) });
}

export async function POST(req: Request) {
  const a = await requireAccount();
  if (a instanceof Response) return a;
  const body = (await req.json().catch(() => ({}))) as { name?: string; website?: string };
  const website = normalizeWebsite(body.website);
  if (!body.name || !website) return fail("This business has no website to check.");
  const limit = a.plan?.checksPerMonth;
  if (limit != null && (await db.checksThisMonth(a.user.id)) >= limit) return fail(`Your plan includes ${limit} website checks a month. More come on the 1st, or switch plans.`, 429);
  await db.purgeExpiredChecks();
  const pb = await db.getPlaybook(a.user.id);
  const agency = { agency_name: pb?.agencyName || a.profile.name || "Your agency", agency_person: pb?.person || a.profile.name || "", agency_line: pb?.summary?.slice(0, 80) || "", agency_email: a.user.email };

  let notes, screenshot: string | null = null;
  if (isDemo() || website.includes(".example")) {
    notes = [
      { title: "This photo is 4.1 MB", text: "It makes up most of the 8.6-second load on phones. A compressed copy would be about 200 KB and look the same.", x: 62, y: 34 },
      { title: "No page title for Google", text: "Search results show \"Home\" instead of the business name and city. It takes five minutes to fix.", x: 22, y: 7 },
      { title: "Order button is too small on phones", text: "It's 24px tall; fingers need about 44px.", x: 50, y: 82 },
    ];
  } else {
    const [site, speed] = await Promise.all([checkWebsite(website), pageSpeed(website)]);
    if (!site.ok) return fail(`We couldn't open ${new URL(website).hostname}: ${site.error?.toLowerCase()}.`);
    notes = notesFor(site, speed);
    screenshot = speed?.screenshot ?? null;
    if (!notes.length) return fail("This site passed every check. Nothing to pin, so no check was made.");
  }
  const check = await db.createCheck({
    id: newCheckId(), user_id: a.user.id, business: body.name.slice(0, 120), website, notes, screenshot, tested_at: new Date().toISOString(),
    ...agency, expires_at: new Date(Date.now() + config.checkLifetimeDays * 86400_000).toISOString(),
  });
  return json({ id: check.id, url: `${config.appUrl}/c/${check.id}` });
}
