// Reads a business's own homepage, live, once per search. Code works out the facts; AI only ranks.
import { fetchPage } from "../net";
import { robotsAllows } from "./robots";

export interface SiteFacts {
  url: string;
  finalUrl: string;
  ok: boolean;
  error?: string;
  blockedByRobots?: boolean;
  status?: number;
  https: boolean;
  title: string | null;
  titleIsGeneric: boolean;
  description: string | null;
  hasViewport: boolean;
  copyrightYear: number | null;
  builder: string | null;
  oldBuilder: boolean;
  booking: string | null; // provider name, or "link"
  ordering: string | null;
  pdfMenu: string | null; // URL of a PDF menu
  linkedin: string | null;
  instagram: string | null;
  facebook: string | null;
  yelp: string | null;
  careers: string | null;
  jobBoard: string | null; // greenhouse or lever board URL
  email: string | null;
  bytes: number;
  ms: number;
  images: number;
  checkedAt: string;
}

const BOOKING: [RegExp, string][] = [
  [/calendly\.com/i, "Calendly"], [/acuityscheduling\.com|as\.me\//i, "Acuity"], [/vagaro\.com/i, "Vagaro"],
  [/mindbodyonline\.com|mindbody\.io/i, "Mindbody"], [/booksy\.com/i, "Booksy"], [/schedulicity\.com/i, "Schedulicity"],
  [/janeapp\.com/i, "Jane"], [/zocdoc\.com/i, "Zocdoc"], [/opentable\.com/i, "OpenTable"], [/resy\.com/i, "Resy"],
  [/exploretock\.com|tock\.com/i, "Tock"], [/setmore\.com/i, "Setmore"], [/simplybook\./i, "SimplyBook"],
  [/glossgenius\.com/i, "GlossGenius"], [/fresha\.com/i, "Fresha"], [/housecallpro\.com/i, "Housecall Pro"],
  [/servicetitan\.com/i, "ServiceTitan"], [/getjobber\.com|clienthub\.getjobber/i, "Jobber"], [/square\.site\/book|squareup\.com\/appointments/i, "Square Appointments"],
  [/wellnessliving\.com/i, "WellnessLiving"], [/marianatek\.com/i, "Mariana Tek"], [/momence\.com/i, "Momence"],
];
const ORDERING: [RegExp, string][] = [
  [/toasttab\.com/i, "Toast"], [/order\.online/i, "DoorDash storefront"], [/chownow\.com/i, "ChowNow"],
  [/doordash\.com/i, "DoorDash"], [/ubereats\.com/i, "Uber Eats"], [/grubhub\.com/i, "Grubhub"],
  [/square\.site|squareup\.com\/store/i, "Square Online"], [/clover\.com\/online-ordering/i, "Clover"],
  [/cdn\.shopify\.com|myshopify\.com/i, "Shopify"], [/olo\.com/i, "Olo"], [/bentobox/i, "BentoBox"], [/popmenu/i, "Popmenu"],
];
const BUILDERS: [RegExp, string, boolean][] = [
  [/static\.wixstatic\.com|wix\.com/i, "Wix", false], [/squarespace/i, "Squarespace", false], [/webflow/i, "Webflow", false],
  [/framerusercontent|framer\.com/i, "Framer", false], [/cdn\.shopify\.com/i, "Shopify", false],
  [/wp-content|wp-includes/i, "WordPress", false], [/weebly/i, "Weebly", true], [/img1\.wsimg\.com|godaddy/i, "GoDaddy Website Builder", true],
  [/homestead\.com/i, "Homestead", true], [/frontpage/i, "FrontPage", true], [/dreamweaver/i, "Dreamweaver", true],
  [/iweb/i, "iWeb", true], [/jimdo/i, "Jimdo", true], [/\.swf["']/i, "Flash", true], [/vistaprint|webs\.com/i, "Vistaprint", true],
];

const decode = (s: string) => s.replace(/&amp;/g, "&").replace(/&#39;|&apos;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&nbsp;/g, " ").replace(/\s+/g, " ").trim();

function firstHref(html: string, re: RegExp): string | null {
  for (const m of html.matchAll(/href\s*=\s*["']([^"'#]+)["']/gi)) if (re.test(m[1])) return m[1];
  return null;
}

export function analyzeHtml(html: string, finalUrl: string, ms: number, bytes: number, url = finalUrl): SiteFacts {
  const host = new URL(finalUrl).hostname.replace(/^www\./, "");
  const title = decode(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? "") || null;
  const generic = !title || /^(home|homepage|welcome|index|untitled|untitled document|my site|my website|new page|default)$/i.test(title.trim()) || title.toLowerCase().replace(/^www\./, "") === host;
  const desc = html.match(/<meta[^>]+name=["']description["'][^>]*content=["']([^"']*)["']/i)?.[1] ?? null;
  const viewport = /<meta[^>]+name=["']viewport["']/i.test(html);
  const years = [...html.matchAll(/(?:©|&copy;|&#169;|copyright)\s*(?:\d{4}\s*(?:[-–—]|&ndash;)\s*)?((?:19|20)\d{2})/gi)].map((m) => Number(m[1]));
  const thisYear = new Date().getFullYear();
  const copyrightYear = years.filter((y) => y <= thisYear).sort((a, b) => b - a)[0] ?? null;
  const generator = html.match(/<meta[^>]+name=["']generator["'][^>]*content=["']([^"']+)["']/i)?.[1] ?? "";
  let builder: string | null = null;
  let oldBuilder = false;
  for (const [re, name, old] of BUILDERS) if (re.test(generator) || re.test(html.slice(0, 400_000))) { builder = name; oldBuilder = old; break; }
  const wpVersion = generator.match(/WordPress\s+(\d+)\.(\d+)/i);
  if (wpVersion && Number(wpVersion[1]) < 5) { builder = `WordPress ${wpVersion[1]}.${wpVersion[2]}`; oldBuilder = true; }
  let booking: string | null = null;
  for (const [re, name] of BOOKING) if (re.test(html)) { booking = name; break; }
  if (!booking && /(book (now|online|an appointment|a class)|schedule (online|now|an appointment)|request an appointment)/i.test(html)) booking = "link";
  let ordering: string | null = null;
  for (const [re, name] of ORDERING) if (re.test(html)) { ordering = name; break; }
  if (!ordering && /(order online|order now|order ahead|online ordering|start an order)/i.test(html)) ordering = "link";
  let pdfMenu: string | null = null;
  for (const m of html.matchAll(/<a[^>]+href\s*=\s*["']([^"']+\.pdf)(?:\?[^"']*)?["'][^>]*>([\s\S]{0,200}?)<\/a>/gi)) {
    if (/menu/i.test(m[1]) || /menu/i.test(m[2])) { pdfMenu = new URL(m[1], finalUrl).toString(); break; }
  }
  const abs = (h: string | null) => (h ? new URL(h, finalUrl).toString() : null);
  const careers = abs(firstHref(html, /\/(careers?|jobs|join(-our)?-team|employment|work-with-us|hiring)(\/|$|\?)/i));
  const jobBoard = firstHref(html, /boards\.greenhouse\.io\/|job-boards\.greenhouse\.io\/|jobs\.lever\.co\//i);
  const mail = html.match(/href\s*=\s*["']mailto:([^"'?]+)/i)?.[1] ?? null;
  return {
    url, finalUrl, ok: true, https: finalUrl.startsWith("https:"),
    title, titleIsGeneric: generic, description: desc ? decode(desc) : null, hasViewport: viewport, copyrightYear,
    builder, oldBuilder, booking, ordering, pdfMenu,
    linkedin: firstHref(html, /linkedin\.com\/(company|in|school)\//i),
    instagram: firstHref(html, /instagram\.com\/[^/]+/i),
    facebook: firstHref(html, /facebook\.com\/[^/]+/i),
    yelp: firstHref(html, /yelp\.com\/biz\//i),
    careers, jobBoard,
    email: mail && /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(mail) ? decodeURIComponent(mail) : null,
    bytes, ms, images: (html.match(/<img\b/gi) ?? []).length,
    checkedAt: new Date().toISOString(),
  };
}

function failed(url: string, error: string, extra: Partial<SiteFacts> = {}): SiteFacts {
  return {
    url, finalUrl: url, ok: false, error, https: url.startsWith("https:"), title: null, titleIsGeneric: true, description: null,
    hasViewport: false, copyrightYear: null, builder: null, oldBuilder: false, booking: null, ordering: null, pdfMenu: null,
    linkedin: null, instagram: null, facebook: null, yelp: null, careers: null, jobBoard: null, email: null, bytes: 0, ms: 0, images: 0,
    checkedAt: new Date().toISOString(), ...extra,
  };
}

/** One visit per site per search: robots.txt, then the homepage. */
export async function checkWebsite(url: string, signal?: AbortSignal): Promise<SiteFacts> {
  try {
    if (!(await robotsAllows(url, signal))) return failed(url, "robots.txt asks us not to visit", { blockedByRobots: true });
    const page = await fetchPage(url, { signal });
    if (page.status >= 400) return failed(url, `The site answered ${page.status}`, { status: page.status, finalUrl: page.url });
    if (!/html|text\/plain|^$/i.test(page.contentType)) return failed(url, "Not a web page", { finalUrl: page.url });
    return { ...analyzeHtml(page.html, page.url, page.ms, page.bytes, url), status: page.status };
  } catch (err) {
    if (signal?.aborted) throw err;
    const msg = err instanceof Error ? err.message : String(err);
    return failed(url, /timeout|aborted/i.test(msg) ? "The site did not answer in 9 seconds" : /ENOTFOUND|getaddrinfo/i.test(msg) ? "The address does not exist anymore" : "The site could not be opened");
  }
}

/** "Same business, two ways": the name and the website domain must match. */
export function nameMatchesDomain(name: string, url: string): boolean {
  let host: string;
  try { host = new URL(url).hostname.replace(/^www\./, ""); } catch { return false; }
  // Website builders host many businesses on one domain; then compare the path or subdomain.
  const label = host.split(".").slice(0, -1).join("").replace(/[^a-z0-9]/g, "") + new URL(url).pathname.toLowerCase().replace(/[^a-z0-9]/g, "");
  const words = name.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/&/g, " and ").split(/[^a-z0-9]+/)
    .filter((w) => w.length >= 3 && !["the", "and", "llc", "inc", "company", "co", "denver", "colorado"].includes(w));
  if (!words.length) return true;
  if (words.some((w) => label.includes(w.slice(0, Math.max(4, Math.ceil(w.length * 0.7)))))) return true;
  const initials = name.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean).map((w) => w[0]).join("");
  return initials.length >= 2 && label.startsWith(initials);
}
