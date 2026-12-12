import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { account } from "@/lib/auth";
import { db } from "@/lib/db";
import { overallProgress } from "@/lib/playbook";
import { longDate, shortDate, mountainTime } from "@/lib/time";
import { BriefArches } from "@/components/BriefArches";
import { WinMark, usd } from "@/components/WinMark";
import { LastSearch } from "@/components/LastSearch";

export const metadata = { title: "Overview" };

const times = (n: number) => (n === 1 ? "once" : n === 2 ? "twice" : `${n} times`);

export default async function Overview() {
  const a = (await account())!;
  const [scouts, leads, checks, pb] = await Promise.all([db.listScouts(a.user.id), db.listLeads(a.user.id), db.listChecks(a.user.id), db.getPlaybook(a.user.id)]);
  const weekAgo = new Date(Date.now() - 7 * 86400_000).toISOString();
  const twoWeeksAgo = new Date(Date.now() - 14 * 86400_000).toISOString();
  const savedWeek = leads.filter((l) => l.created_at >= weekAgo).length;
  const savedPrev = leads.filter((l) => l.created_at >= twoWeeksAgo && l.created_at < weekAgo).length;
  const opened = checks.filter((c) => c.opens > 0);
  const won = leads.filter((l) => l.status === "won" && l.updated_at.startsWith(String(new Date().getFullYear())));
  const wonTotal = won.reduce((s, l) => s + (Number(l.value) || 0), 0);
  const meetings = leads.filter((l) => l.status === "meeting").length;
  const recentOpen = [...opened].sort((x, y) => (y.last_opened_at ?? "").localeCompare(x.last_opened_at ?? ""))[0];
  const pct = overallProgress(pb);
  const perDay = a.plan?.searchesPerDay ?? 0;

  return (
    <main className="app__main">
      <div className="only-desktop">
        <section className="sg-brief sg-brief--wide" aria-label="Today">
          <BriefArches />
          <p className="sg-brief__big">{a.active ? a.searchesLeft : 0}</p>
          <div>
            <p className="sg-brief__date">{longDate()}</p>
            <p className="sg-brief__text">
              {a.active ? `searches left today.` : "Pick a plan to start searching."}
              {recentOpen && ` ${recentOpen.business} opened your website check ${times(recentOpen.opens)}.`}
            </p>
          </div>
        </section>

        <div className="sg-stats" style={{ marginTop: "var(--space-5)" }}>
          <div className="sg-stat"><p className="sg-stat__label">Leads saved this week</p><p className="sg-stat__value">{savedWeek}</p><p className="sg-stat__delta">{savedWeek === savedPrev ? "Same as last week" : savedWeek > savedPrev ? `${savedWeek - savedPrev} more than last week` : `${savedPrev - savedWeek} fewer than last week`}</p></div>
          <div className="sg-stat"><p className="sg-stat__label">Checks opened</p><p className="sg-stat__value">{opened.reduce((s, c) => s + c.opens, 0)}</p><p className="sg-stat__delta">{checks.length ? `${Math.round((opened.length / checks.length) * 100)}% of checks sent` : "No checks yet"}</p></div>
          <div className="sg-stat"><p className="sg-stat__label">Meetings</p><p className="sg-stat__value">{meetings}</p><p className="sg-stat__delta">In your pipeline now</p></div>
          <div className="sg-stat"><p className="sg-stat__label">Deals won</p><p className="sg-stat__value">{won.length}</p><p className="sg-stat__delta">{usd(wonTotal)} in total</p></div>
        </div>

        <div className="overview-grid">
          <LastSearch view="desktop" />
          <aside className="card stack-s" aria-label="Saved scouts">
            <div className="sg-section" style={{ margin: 0 }}><h2 className="sg-heading" style={{ fontSize: 20 }}>Saved scouts</h2><Link className="sg-link sg-body-s" href="/app/scouts/new">New scout</Link></div>
            {scouts.slice(0, 3).map((s) => (
              <Link key={s.id} className="scout-item" href={`/app/scouts/${s.id}`}>
                <span className="scout-item__top"><span className="sg-title" style={{ fontSize: 15 }}>{s.name}</span>{s.last_count != null && <span className="sg-body-s sg-soft">{s.last_count} checked</span>}</span>
                <span className="sg-body-s sg-soft">{s.brief}</span>
                <span className="sg-progress" aria-hidden="true"><i style={{ width: s.last_run_at ? "100%" : "0%" }} /></span>
                <span className="sg-body-s sg-muted">{s.last_run_at ? `Last searched ${shortDate(s.last_run_at)} at ${mountainTime(s.last_run_at)}` : "Not searched yet"}</span>
              </Link>
            ))}
            {!scouts.length && <p className="sg-body-s sg-soft">Save a search brief to run it again with one click.</p>}
            <hr className="divider" />
            <p className="sg-title" style={{ fontSize: 15 }}>Your Playbook is {pct}% done</p>
            <p className="sg-body-s sg-soft">{pct < 100 ? "Answer a few short questions so searches score the clients you want higher." : "Searches use it to pick, score and write."}</p>
            <Link className="sg-btn sg-btn--secondary sg-btn--small" href="/app/playbook" style={{ justifySelf: "start" }}>{pct < 100 ? "Answer questions" : "Open Playbook"}</Link>
          </aside>
        </div>
      </div>

      <div className="only-phone stack">
        <LastSearch view="phone" searchesLeft={a.active ? a.searchesLeft : 0} perDay={perDay} playbookSite={pb?.website ?? ""} />
        <div className="sg-win"><WinMark /><div><p className="sg-win__label">Won with Signnlo this year</p><p className="sg-win__amount">{usd(wonTotal)}</p></div></div>
        {scouts.length > 0 && (
          <section className="stack-s">
            <h2 className="sg-heading">Your scouts</h2>
            <ul className="sg-list">
              {scouts.slice(0, 4).map((s) => (
                <li key={s.id}><Link className="sg-row" href={`/app/scouts/${s.id}`}><span className="sg-row__main"><p className="sg-row__title">{s.name}</p><p className="sg-row__sub">{s.brief}</p></span><ChevronRight className="sg-row__chev" aria-hidden="true" /></Link></li>
              ))}
            </ul>
          </section>
        )}
      </div>
    </main>
  );
}
