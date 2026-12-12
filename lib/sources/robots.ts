// Reads robots.txt and answers "may SignnloBot fetch this path?".
import { config } from "../config";

const cache = new Map<string, { rules: { allow: boolean; path: string }[]; at: number }>();

function parse(txt: string) {
  const groups: { agents: string[]; rules: { allow: boolean; path: string }[] }[] = [];
  let current: (typeof groups)[number] | null = null;
  let lastWasAgent = false;
  for (const raw of txt.split(/\r?\n/)) {
    const line = raw.replace(/#.*/, "").trim();
    const m = line.match(/^([a-z-]+)\s*:\s*(.*)$/i);
    if (!m) continue;
    const key = m[1].toLowerCase();
    const value = m[2].trim();
    if (key === "user-agent") {
      if (!current || !lastWasAgent) { current = { agents: [], rules: [] }; groups.push(current); }
      current.agents.push(value.toLowerCase());
      lastWasAgent = true;
    } else {
      lastWasAgent = false;
      if (!current) continue;
      if (key === "disallow" && value) current.rules.push({ allow: false, path: value });
      if (key === "allow" && value) current.rules.push({ allow: true, path: value });
    }
  }
  const mine = groups.find((g) => g.agents.some((a) => a.includes("signnlo")));
  const any = groups.find((g) => g.agents.includes("*"));
  return (mine ?? any)?.rules ?? [];
}

function matches(rulePath: string, path: string) {
  const re = new RegExp("^" + rulePath.replace(/[.+?^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\\\$$/, "$"));
  return re.test(path);
}

export async function robotsAllows(pageUrl: string, signal?: AbortSignal): Promise<boolean> {
  const u = new URL(pageUrl);
  const origin = u.origin;
  let entry = cache.get(origin);
  if (!entry || Date.now() - entry.at > 6 * 3600_000) {
    let rules: { allow: boolean; path: string }[] = [];
    try {
      const t = AbortSignal.timeout(5000);
      const res = await fetch(`${origin}/robots.txt`, { signal: signal ? AbortSignal.any([t, signal]) : t, headers: { "user-agent": config.userAgent } });
      if (res.ok) rules = parse((await res.text()).slice(0, 200_000));
    } catch { /* no robots.txt means allowed */ }
    entry = { rules, at: Date.now() };
    cache.set(origin, entry);
  }
  const path = u.pathname + u.search;
  let best: { allow: boolean; path: string } | null = null;
  for (const r of entry.rules) if (matches(r.path, path) && (!best || r.path.length > best.path.length)) best = r;
  return best ? best.allow : true;
}
