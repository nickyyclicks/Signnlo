import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { account } from "@/lib/auth";
import { db } from "@/lib/db";
import { config } from "@/lib/config";
import { shortDate } from "@/lib/time";
import { Empty } from "@/components/Empty";

export const metadata = { title: "Checks" };

export default async function ChecksPage() {
  const a = (await account())!;
  await db.purgeExpiredChecks();
  const checks = await db.listChecks(a.user.id);
  const used = await db.checksThisMonth(a.user.id);
  const limit = a.plan?.checksPerMonth;
  return (
    <main className="app__main">
      <div className="page-head">
        <div><h1 className="sg-display-m">Website checks</h1><p className="sg-body-s sg-soft">Shareable pages with three pinned notes. Each is deleted after 30 days. {limit != null ? `${used} of ${limit} used this month.` : `${used} made this month.`}</p></div>
      </div>
      {!checks.length ? (
        <Empty title="No checks yet" text="Open a lead and tap Send check. Signnlo tests their site on a phone and pins three quick fixes, with your name on it." action="Find a lead" href="/app" />
      ) : (
        <ul className="sg-list">
          {checks.map((c) => (
            <li key={c.id}>
              <Link className="sg-row" href={`/c/${c.id}`} target="_blank">
                <span className="sg-row__main">
                  <p className="sg-row__title">{c.business}</p>
                  <p className="sg-row__sub">{c.opens ? `Opened ${c.opens === 1 ? "once" : `${c.opens} times`}, last on ${shortDate(c.last_opened_at!)}` : "Not opened yet"} · made {shortDate(c.created_at)} · deleted {shortDate(c.expires_at)}</p>
                </span>
                <span className="sg-body-s sg-muted only-desktop">{config.appUrl.replace(/^https?:\/\//, "")}/c/{c.id}</span>
                <ExternalLink className="sg-row__chev" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
