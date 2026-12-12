# Signnlo

A US-only prospecting tool for small agencies and freelancers. You describe the clients you want and click **Search**. Signnlo then searches live in free public sources, checks each business's website on the spot, and has Google Gemini (free tier) score them and explain why. Search results stay in your browser tab and are never stored. See `CLAUDE.md` for the owner's rules and `signnlo-design/DESIGN.md` for the design system.

## Try it now (demo mode, no keys)

Without Supabase keys, Signnlo runs in **demo mode**: you are signed in as a demo agency on the Pro plan, searches show made-up sample businesses (with `.example` web addresses), and saved items go into a local file, `.data/db.json`.

```bash
npm install
```

```bash
npm run dev
```

Open http://localhost:3000. The website is at `/`, the app at `/app`.

## Going live: what to set up, in order

1. **GitHub**: this repository is private and Hostinger deploys from it.
2. **Supabase** (free plan, one project): open SQL Editor, paste all of `supabase/schema.sql`, click Run. In Authentication > URL Configuration, set the Site URL to your domain, and add `https://YOUR-DOMAIN/auth/callback` as a redirect URL. Copy the Project URL, the anon key and the service_role key from Project settings > API.
3. **Gemini**: at aistudio.google.com, choose Get API key, without a billing account. Copy the current Flash-Lite model name from AI Studio into `GEMINI_MODEL`.
4. **PageSpeed Insights**: in Google Cloud, enable "PageSpeed Insights API" and create an API key (no card needed).
5. **Mollie**: Developers > API keys. Start with the `test_` key. Enable card payments in US dollars.
6. **Hostinger** (Business Web Hosting): Websites > Create site > Web App > connect this GitHub repository. Build command `npm run build`, start command `npm start`, Node 20 or newer. Paste every variable from `.env.example` into the app's environment variables, with your real values. Set `APP_URL` to your domain, for example `https://signnlo.com`.

Secrets go only in Hostinger's environment variables, never in the code.

## How a search works

`lib/search.ts` runs one search and streams each step to the Ask Signnlo panel:

1. OpenStreetMap through a public Overpass server that allows commercial use (`lib/sources/overpass.ts`), never overpass-api.de.
2. The Colorado business register on data.colorado.gov, for businesses registered recently (`lib/sources/colorado.ts`).
3. Each business's homepage, fetched once, following robots.txt (`lib/sources/website.ts`).
4. Wayback Machine history (about 24 requests a minute) and PageSpeed for the top 10.
5. **One** Gemini request ranks all ~20 businesses (`lib/score.ts`). Any reason that doesn't point at a real, sourced fact is dropped. If Gemini can't be reached, scores come from the code checks alone.

The server keeps only a count of searches per day (limits reset at midnight Pacific time).

## Checks

```bash
npm test
```

```bash
npm run typecheck
```

## Not built yet (from the plan's "Next" and "Later")

Hiring checks on Greenhouse and Lever boards beyond homepage links, GDELT news, lookalikes, custom questions, replies on pins, team seats for Studio, and SAM.gov bids.
