// Website-to-Playbook: reads the agency's own site live (homepage plus up to two pages) and fills the Playbook.
import { fetchPage } from "./net";
import { robotsAllows } from "./sources/robots";
import { askGemini } from "./gemini";
import type { Playbook } from "./types";

function text(html: string) {
  return html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<[^>]+>/g, " ").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;/g, "'").replace(/\s+/g, " ").trim();
}

export async function readAgencySite(url: string): Promise<{ partial: Partial<Playbook>; facts: number; pages: string[] }> {
  const pages: { url: string; text: string; title: string }[] = [];
  if (!(await robotsAllows(url))) throw new Error("This site's robots.txt asks us not to read it");
  const home = await fetchPage(url, { timeoutMs: 10000 });
  pages.push({ url: home.url, text: text(home.html).slice(0, 6000), title: home.html.match(/<title[^>]*>([^<]*)/i)?.[1]?.trim() ?? "" });
  const links = [...home.html.matchAll(/href\s*=\s*["']([^"'#]+)["']/gi)].map((m) => { try { return new URL(m[1], home.url); } catch { return null; } })
    .filter((u): u is URL => !!u && u.hostname === new URL(home.url).hostname && /about|services|work|portfolio|clients|pricing/i.test(u.pathname));
  for (const link of [...new Map(links.map((l) => [l.pathname, l])).values()].slice(0, 2)) {
    try {
      if (!(await robotsAllows(link.toString()))) continue;
      const p = await fetchPage(link.toString(), { timeoutMs: 8000 });
      pages.push({ url: p.url, text: text(p.html).slice(0, 4000), title: "" });
    } catch { /* skip pages that fail */ }
  }
  const all = pages.map((p) => p.text).join("\n\n");
  const schema = {
    type: "OBJECT",
    properties: {
      agencyName: { type: "STRING" }, city: { type: "STRING" }, summary: { type: "STRING" },
      services: { type: "ARRAY", items: { type: "STRING" } }, prices: { type: "STRING" },
      idealClients: { type: "ARRAY", items: { type: "STRING" } }, bestClients: { type: "ARRAY", items: { type: "STRING" } },
      voice: { type: "STRING", enum: ["friendly", "formal"] }, proof: { type: "ARRAY", items: { type: "STRING" } },
    },
    required: ["agencyName", "summary", "services"],
  };
  const prompt = [
    "Read this agency's own public website text and fill in its profile. Use only what the text says; leave a field empty if it isn't there.",
    "summary: one plain sentence. services: short names. idealClients: kinds of businesses it serves (plural, like \"Bakeries\"). bestClients: client business names it shows in its portfolio. proof: short results it claims. prices: only if stated.",
    `Website text:\n${all.slice(0, 12000)}`,
  ].join("\n\n");
  try {
    const r = await askGemini<Partial<Playbook>>(prompt, schema);
    const facts = [r.agencyName, r.city, r.summary, r.prices, r.voice].filter(Boolean).length + (r.services?.length ?? 0) + (r.idealClients?.length ?? 0) + (r.bestClients?.length ?? 0) + (r.proof?.length ?? 0);
    return { partial: r, facts, pages: pages.map((p) => p.url) };
  } catch {
    const desc = home.html.match(/<meta[^>]+name=["']description["'][^>]*content=["']([^"']*)["']/i)?.[1] ?? "";
    const name = pages[0].title.split(/[|–—-]/)[0].trim();
    const known = ["Website design", "SEO", "Branding", "Social media", "Copywriting", "Photography", "Google Business Profile"];
    const services = known.filter((s) => all.toLowerCase().includes(s.toLowerCase().split(" ")[0]));
    return { partial: { agencyName: name, summary: desc, services }, facts: [name, desc].filter(Boolean).length + services.length, pages: pages.map((p) => p.url) };
  }
}
