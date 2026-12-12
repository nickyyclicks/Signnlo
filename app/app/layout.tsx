import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { account, initials } from "@/lib/auth";
import { db } from "@/lib/db";
import { overallProgress } from "@/lib/playbook";
import { SideNav, TabBar } from "@/components/Nav";
import { Logo } from "@/components/Logo";
import { WinMark, usd } from "@/components/WinMark";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const a = await account();
  if (!a) redirect("/signin");
  const [scouts, leads, checks, pb] = await Promise.all([db.listScouts(a.user.id), db.listLeads(a.user.id), db.listChecks(a.user.id), db.getPlaybook(a.user.id)]);
  const year = String(new Date().getFullYear());
  const won = leads.filter((l) => l.status === "won" && l.updated_at.startsWith(year)).reduce((s, l) => s + (Number(l.value) || 0), 0);
  const name = a.profile.name || pb?.person || a.user.email;
  const perDay = a.plan?.searchesPerDay ?? 0;
  return (
    <div className="app" data-shell>
      <SideNav data={{ scouts: scouts.map((s) => ({ id: s.id, name: s.name })), savedLeads: leads.length, checks: checks.length, playbookPct: overallProgress(pb) }}>
        <div className="nav-foot">
          <div className="sg-win nav-win"><WinMark /><div><p className="sg-win__label">Won this year</p><p className="sg-win__amount">{usd(won)}</p></div></div>
          <Link className="nav-credits" href="/app/plans">
            <span className="nav-credits__row"><span>{a.active ? `${a.searchesLeft} of ${perDay} searches left` : "No plan yet"}</span><span>{a.plan?.name ?? "Pick a plan"}</span></span>
            <span className="sg-progress" aria-hidden="true"><i style={{ width: `${perDay ? (a.searchesLeft / perDay) * 100 : 0}%` }} /></span>
          </Link>
          <Link className="nav-account" href="/app/settings">
            <span className="sg-avatar sg-avatar--ember">{initials(name)}</span>
            <span style={{ minWidth: 0 }}><p className="sg-body-s" style={{ fontWeight: 500 }}>{name}</p><p className="sg-body-s sg-soft" style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{pb?.website ? new URL(pb.website).hostname.replace(/^www\./, "") : a.user.email}</p></span>
          </Link>
        </div>
      </SideNav>
      <div className="app__phonebar">
        <Link href="/app" aria-label="Today"><Logo className="" /></Link>
        <Link href="/app/settings" className="sg-avatar" aria-label="Settings">{initials(name)}</Link>
      </div>
      {children}
      <Suspense><TabBar /></Suspense>
    </div>
  );
}
