// Every setting in one place. Keys come from environment variables (Hostinger), never from code.

const env = (name: string) => (process.env[name] ?? "").trim();

// Accepts the site address however it was typed ("site.com", "https://site.com/", with quotes)
// and keeps only "https://site.com", so links and redirects never break.
function siteAddress(raw: string) {
  let v = raw.replace(/^["']+|["']+$/g, "").trim();
  if (!v) return "";
  if (!/^https?:\/\//i.test(v)) v = `https://${v}`;
  try { return new URL(v).origin; } catch { return ""; }
}

export const config = {
  appUrl: siteAddress(env("APP_URL")) || "http://localhost:3000",
  userAgent: "SignnloBot/1.0 (+https://signnlo.com/bot; checks one page per site, follows robots.txt)",

  supabaseUrl: env("NEXT_PUBLIC_SUPABASE_URL"),
  supabaseAnonKey: env("NEXT_PUBLIC_SUPABASE_ANON_KEY"),
  supabaseServiceKey: env("SUPABASE_SERVICE_ROLE_KEY"),

  geminiKey: env("GEMINI_API_KEY"),
  // Gemini models are renamed and retired often: change the name here (or in GEMINI_MODEL), nowhere else.
  geminiModel: env("GEMINI_MODEL") || "gemini-2.5-flash-lite",
  geminiRpm: Number(env("GEMINI_RPM") || 15),
  geminiDailyLimit: Number(env("GEMINI_DAILY_LIMIT") || 500),

  pagespeedKey: env("PAGESPEED_API_KEY"),

  overpassUrls: [
    env("OVERPASS_URL") || "https://overpass.private.coffee/api/interpreter",
    env("OVERPASS_BACKUP_URL") || "https://maps.mail.ru/osm/tools/overpass/api/interpreter",
  ].filter((u) => u && !u.includes("overpass-api.de")),

  socrataToken: env("SOCRATA_APP_TOKEN"),
  coloradoDataset: "https://data.colorado.gov/resource/4ykn-tg5h.json",

  mollieKey: env("MOLLIE_API_KEY"),

  // Email confirmation at sign-up. Off for now (Supabase's built-in email only sends a few an hour).
  // Set CONFIRM_EMAILS=1 in Hostinger once account emails go through the Hostinger business email.
  confirmEmails: env("CONFIRM_EMAILS") === "1",

  // How many businesses one search checks, and how many get a PageSpeed test.
  searchSize: 20,
  pagespeedTop: 10,
  checkLifetimeDays: 30,
};

export const hasSupabase = () => Boolean(config.supabaseUrl && config.supabaseAnonKey && config.supabaseServiceKey);
export const isDemo = () => env("DEMO_MODE") === "1" || !hasSupabase();
