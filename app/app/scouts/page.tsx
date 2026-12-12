import Link from "next/link";
import { ChevronRight, Radar, Plus } from "lucide-react";
import { account } from "@/lib/auth";
import { db } from "@/lib/db";
import { shortDate, mountainTime } from "@/lib/time";

export const metadata = { title: "Scouts" };

export default async function ScoutsPage() {
  const a = (await account())!;
  const scouts = await db.listScouts(a.user.id);
  return (
    <main className="app__main">
      <div className="page-head">
        <h1 className="sg-display-m">Scouts</h1>
        <Link className="sg-btn sg-btn--primary sg-btn--small" href="/app/scouts/new"><Plus aria-hidden="true" />New scout</Link>
      </div>
      {scouts.length ? (
        <ul className="sg-list">
          {scouts.map((s) => (
            <li key={s.id}>
              <Link className="sg-row" href={`/app/scouts/${s.id}`}>
                <span className="sg-avatar" aria-hidden="true"><Radar width={20} height={20} /></span>
                <span className="sg-row__main"><p className="sg-row__title">{s.name}</p><p className="sg-row__sub">{s.last_run_at ? `Last searched ${shortDate(s.last_run_at)} at ${mountainTime(s.last_run_at)}` : s.brief}</p></span>
                <ChevronRight className="sg-row__chev" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="sg-body sg-soft">No saved scouts yet. A saved scout runs again whenever you tap it. Nothing runs on its own.</p>
      )}
      <p className="hint-line" style={{ marginTop: "var(--space-4)" }}>{a.searchesLeft} searches left today{a.plan ? ` on ${a.plan.name}` : ""}.</p>
    </main>
  );
}
