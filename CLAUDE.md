# Signnlo

Signnlo is a US-only AI prospecting tool for small marketing, web and design agencies and freelancers, launching in Colorado. A customer describes the clients they want and clicks **Search**. Signnlo then searches live, right then: it finds businesses in free public sources, checks their websites on the spot, and asks Google Gemini (free tier) to score them from 0 to 100 and explain why each needs help now. Results show with a link to every source, plus a drafted first message and a shareable website check. Signnlo never sends messages for the user.

The full business and feature plan is the "Signnlo business and feature plan" doc; ask the owner for the link if you need it.

## Hard rules (the owner's choices)

- **Only one paid bill: Hostinger.** Everything else must stay free. Never add a paid service, a paid API, or a Google Cloud billing account without asking the owner first.
- **No company database.** Search results are never stored on the server. They live in the browser tab only. A business is stored only when the customer clicks "Save lead" (name, website, status, their notes). Website checks are stored and deleted after 30 days.
- **Live search on click.** No cron jobs, no nightly runs, no background crawling. A saved scout is just the search wording; it runs when the customer clicks it.
- **Gemini free tier only.** Use one Flash-Lite request per search (all ~20 businesses in one prompt, compact facts only), one request per draft. Never use Grounding with Google Search (paid only). Keep the model name in one config setting. Send only public business facts and the agency's own public profile, never customers' private notes. Enforce daily limits per plan and queue requests to stay under the per-minute limit. Show "Searches are back at midnight Pacific time" when the daily quota is used up. Never create extra Google projects to get more quota.
- **US customers only.** Required by Gemini's free-tier terms. Block sign-ups from the EEA, Switzerland and the UK; require a US billing address; users must be 18 or older.
- **Free data sources only:**
  - OpenStreetMap through a public Overpass server that allows commercial use (not overpass-api.de). Show "© OpenStreetMap contributors" next to results.
  - The Colorado Secretary of State open-data business register (Socrata API on data.colorado.gov) for new businesses.
  - Company websites, fetched live: the homepage and careers page only. Identify Signnlo in the user agent and follow robots.txt.
  - Google PageSpeed Insights API (free key).
  - Wayback Machine CDX API for site history, at most about 24 requests a minute.
  - GDELT DOC 2.0 API for news. Credit GDELT.
  - Greenhouse and Lever public job boards.
- **LinkedIn: links only.** Show the company's own LinkedIn link from its website, or a LinkedIn search link for the company name and city, as an "Open on LinkedIn" button. Never fetch, log in to or scrape LinkedIn (or Indeed or Google Maps).
- **Payments: Mollie**, subscriptions charged in US dollars by card. Plans: Starter $7, Pro $19, Studio $39 a month (yearly: 2 months free). No free plan, no trial.

## Stack

- Next.js (App Router) on Hostinger (Node.js Web App, deployed from GitHub). The live search runs in server routes and streams each step to the Ask Signnlo panel.
- Supabase free plan, **one account, one project**: auth, Playbooks, saved scouts, saved leads, checks, do-not-contact list and daily search counts.
- Plain CSS with the Signnlo tokens and `sg-` classes, `lucide-react` icons, fonts via `next/font/google`.
- Account emails through the Hostinger business email (SMTP).

## Before building any UI

1. Read `signnlo-design/DESIGN.md`.
2. Look at every image in `signnlo-design/screens/`.
3. Build only with the tokens and `sg-` classes from the design system. Don't invent colors, fonts or styles.
4. The app and website are light mode only. Never add a dark mode or a theme switch, even if a library or template offers one.

## Working with the owner

The owner has no coding experience. Explain every step in plain language, without jargon. Ask before installing anything, and say what it is for. After a change, say what they will see and where. Never put API keys in the code; tell the owner where to paste them (Hostinger environment variables, Supabase settings).
