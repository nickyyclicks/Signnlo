// GET /api/health: says which settings are filled in and whether the Supabase tables exist.
// It never shows a key or any customer data, so it is safe to open in a browser.
import { json } from "@/lib/api";
import { config, hasSupabase } from "@/lib/config";
import { admin } from "@/lib/db/supabase";

export const dynamic = "force-dynamic";
const TABLES = ["profiles", "playbooks", "scouts", "leads", "checks", "do_not_contact", "usage"];

export async function GET() {
  const settings = {
    APP_URL: config.appUrl,
    NEXT_PUBLIC_SUPABASE_URL: Boolean(config.supabaseUrl),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: Boolean(config.supabaseAnonKey),
    SUPABASE_SERVICE_ROLE_KEY: Boolean(config.supabaseServiceKey),
    GEMINI_API_KEY: Boolean(config.geminiKey),
    PAGESPEED_API_KEY: Boolean(config.pagespeedKey),
    MOLLIE_API_KEY: Boolean(config.mollieKey),
  };
  const tables: Record<string, string> = {};
  if (hasSupabase()) {
    await Promise.all(TABLES.map(async (t) => {
      try {
        // A normal read (not a "head" one) so Supabase sends back the reason when something is wrong.
        const { error, status } = await admin().from(t).select("*").limit(1);
        tables[t] = error ? `problem (${status}): ${[error.code, error.message, error.hint].filter(Boolean).join(" ") || "no details"}` : "ok";
      } catch (e) { tables[t] = `problem: ${(e as Error).message}`; }
    }));
  }
  const ready = hasSupabase() && Object.values(tables).every((v) => v === "ok");
  return json({ ready, demo: !hasSupabase(), settings, tables });
}
