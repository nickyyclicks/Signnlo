// Google PageSpeed Insights, mobile. Free key, 25,000 requests a day.
import { config } from "../config";
import { fetchJson } from "../net";

export interface SpeedFacts {
  performance: number | null; // 0-100
  lcpSeconds: number | null;
  totalKb: number | null;
  biggestImage: { url: string; kb: number; savingsKb: number } | null;
  screenshot: string | null; // data URL of the phone view
  reportUrl: string;
  testedAt: string;
}

interface Psi {
  lighthouseResult?: {
    categories?: { performance?: { score?: number } };
    audits?: Record<string, { numericValue?: number; details?: { data?: string; items?: { url?: string; totalBytes?: number; wastedBytes?: number }[] } }>;
  };
}

export async function pageSpeed(siteUrl: string, signal?: AbortSignal): Promise<SpeedFacts | null> {
  const params = new URLSearchParams({ url: siteUrl, strategy: "mobile", category: "performance" });
  if (config.pagespeedKey) params.set("key", config.pagespeedKey);
  try {
    const data = await fetchJson<Psi>(`https://www.googleapis.com/pagespeedonline/v5/runPagespeed?${params}`, { signal, timeoutMs: 60000 });
    const a = data.lighthouseResult?.audits ?? {};
    const imgs = [...(a["uses-responsive-images"]?.details?.items ?? []), ...(a["modern-image-formats"]?.details?.items ?? []), ...(a["uses-optimized-images"]?.details?.items ?? [])]
      .filter((i) => i.url && i.totalBytes).sort((x, y) => (y.totalBytes ?? 0) - (x.totalBytes ?? 0));
    const big = imgs[0];
    const perf = data.lighthouseResult?.categories?.performance?.score;
    return {
      performance: typeof perf === "number" ? Math.round(perf * 100) : null,
      lcpSeconds: a["largest-contentful-paint"]?.numericValue ? Math.round(a["largest-contentful-paint"].numericValue / 100) / 10 : null,
      totalKb: a["total-byte-weight"]?.numericValue ? Math.round(a["total-byte-weight"].numericValue / 1024) : null,
      biggestImage: big ? { url: big.url!, kb: Math.round((big.totalBytes ?? 0) / 1024), savingsKb: Math.round((big.wastedBytes ?? 0) / 1024) } : null,
      screenshot: a["final-screenshot"]?.details?.data ?? null,
      reportUrl: `https://pagespeed.web.dev/analysis?url=${encodeURIComponent(siteUrl)}&form_factor=mobile`,
      testedAt: new Date().toISOString(),
    };
  } catch (err) {
    if (signal?.aborted) throw err;
    return null;
  }
}
