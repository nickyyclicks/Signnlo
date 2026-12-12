import { CirclePlus, Gauge, Clock, Globe, BriefcaseBusiness, CalendarX, TrendingUp, Trophy } from "lucide-react";
import type { Signal } from "@/lib/types";

const STYLE: Record<Signal["key"], { cls: string; Icon: typeof Gauge }> = {
  new: { cls: "new", Icon: CirclePlus },
  slow: { cls: "slow", Icon: Gauge },
  basics: { cls: "slow", Icon: Gauge },
  tech: { cls: "slow", Icon: CalendarX },
  stale: { cls: "stale", Icon: Clock },
  noSite: { cls: "stale", Icon: Globe },
  hire: { cls: "hire", Icon: BriefcaseBusiness },
};

export function SignalBadge({ signal }: { signal: Pick<Signal, "key" | "label"> }) {
  const s = STYLE[signal.key] ?? STYLE.stale;
  return <span className={`sg-badge sg-badge--${s.cls}`}><s.Icon aria-hidden="true" />{signal.label}</span>;
}

/** At most two badges per lead. */
export function Badges({ signals }: { signals: Pick<Signal, "key" | "label">[] }) {
  if (!signals.length) return null;
  return <div className="sg-lead__badges">{signals.slice(0, 2).map((s) => <SignalBadge key={s.key + s.label} signal={s} />)}</div>;
}

export function WonBadge() {
  return <span className="sg-badge sg-badge--won"><Trophy aria-hidden="true" />Won</span>;
}
export function NewsBadge() {
  return <span className="sg-badge sg-badge--growth"><TrendingUp aria-hidden="true" />In the news</span>;
}
