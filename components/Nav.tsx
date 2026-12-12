"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { LayoutGrid, Radar, Plus, Building2, SquareKanban, MessageSquare, BookOpen, ChartColumn, Sunrise, Settings } from "lucide-react";
import { Logo } from "./Logo";

export interface NavData {
  scouts: { id: string; name: string }[];
  savedLeads: number;
  checks: number;
  playbookPct: number;
}

export function SideNav({ data, children }: { data: NavData; children?: React.ReactNode }) {
  const path = usePathname();
  const cur = (href: string, exact = false) => ((exact ? path === href : path === href || path.startsWith(href + "/")) ? "page" : undefined);
  return (
    <nav className="sg-sidenav app__nav" aria-label="Main">
      <Link href="/app" aria-label="Overview"><Logo /></Link>
      <Link className="sg-sidenav__item" href="/app" aria-current={cur("/app", true)}><LayoutGrid aria-hidden="true" /><span className="sg-sidenav__label">Overview</span></Link>
      <p className="nav-group">Scouts</p>
      {data.scouts.slice(0, 6).map((s) => (
        <Link key={s.id} className="sg-sidenav__item" href={`/app/scouts/${s.id}`} aria-current={cur(`/app/scouts/${s.id}`)}><Radar aria-hidden="true" /><span className="sg-sidenav__label">{s.name}</span></Link>
      ))}
      <Link className="sg-sidenav__item" href="/app/scouts/new" aria-current={cur("/app/scouts/new")}><Plus aria-hidden="true" /><span className="sg-sidenav__label">New scout</span></Link>
      <p className="nav-group">Workspace</p>
      <Link className="sg-sidenav__item" href="/app/leads" aria-current={cur("/app/leads")}><Building2 aria-hidden="true" /><span className="sg-sidenav__label">Saved leads</span>{data.savedLeads > 0 && <span className="sg-sidenav__count">{data.savedLeads}</span>}</Link>
      <Link className="sg-sidenav__item" href="/app/pipeline" aria-current={cur("/app/pipeline")}><SquareKanban aria-hidden="true" /><span className="sg-sidenav__label">Pipeline</span></Link>
      <Link className="sg-sidenav__item" href="/app/checks" aria-current={cur("/app/checks")}><MessageSquare aria-hidden="true" /><span className="sg-sidenav__label">Checks</span>{data.checks > 0 && <span className="sg-sidenav__count">{data.checks}</span>}</Link>
      <Link className="sg-sidenav__item" href="/app/playbook" aria-current={cur("/app/playbook")}><BookOpen aria-hidden="true" /><span className="sg-sidenav__label">Playbook</span><span className="sg-sidenav__count">{data.playbookPct}%</span></Link>
      <Link className="sg-sidenav__item" href="/app/search" aria-current={cur("/app/search")}><ChartColumn aria-hidden="true" /><span className="sg-sidenav__label">Results</span></Link>
      <Link className="sg-sidenav__item" href="/app/settings" aria-current={cur("/app/settings")}><Settings aria-hidden="true" /><span className="sg-sidenav__label">Settings</span></Link>
      <div className="sg-sidenav__foot">{children}</div>
    </nav>
  );
}

export function TabBar() {
  const path = usePathname();
  const params = useSearchParams();
  const tab = (href: string, match: (p: string) => boolean) => (match(path) ? "page" : undefined);
  void params;
  return (
    <div className="app__tabs">
      <nav className="sg-tabbar" aria-label="Main">
        <Link className="sg-tab" href="/app" aria-current={tab("/app", (p) => p === "/app" || p.startsWith("/app/lead") && !p.startsWith("/app/leads"))}><Sunrise aria-hidden="true" />Today</Link>
        <Link className="sg-tab" href="/app/scouts" aria-current={tab("/app/scouts", (p) => p.startsWith("/app/scouts") || p.startsWith("/app/search"))}><Radar aria-hidden="true" />Scouts</Link>
        <Link className="sg-tab" href="/app/pipeline" aria-current={tab("/app/pipeline", (p) => p.startsWith("/app/pipeline") || p.startsWith("/app/leads"))}><SquareKanban aria-hidden="true" />Pipeline</Link>
        <Link className="sg-tab" href="/app/checks" aria-current={tab("/app/checks", (p) => p.startsWith("/app/checks"))}><MessageSquare aria-hidden="true" />Checks</Link>
      </nav>
    </div>
  );
}
