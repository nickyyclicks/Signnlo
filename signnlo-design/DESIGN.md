# Signnlo design system: rules for building the app and website

Read this file and look at every image in `screens/` before building or changing any UI. Use only what is defined here. Never invent new colors, fonts, radii or one-off styles. If a page needs a piece that doesn't exist, add it to `components.css` using tokens, then use it.

## The look in one line

Bright and calm: cool white grounds, navy ink text, ultramarine (Broadcast) for actions, ember orange only for the hot lead, wins and "Send check". Newsreader serif for headlines and big numbers, Onest for everything else. The signature is the broadcast arch.

## Light mode only

The website and the app are **light mode only**. Do not build a dark mode, a theme switch or a `prefers-color-scheme: dark` style, and do not use `dark:` classes. `tokens.css` sets `color-scheme: light`. Add `<meta name="color-scheme" content="light">` to the root layout's head.

## Setup (Next.js App Router, hosted on Hostinger, data on Supabase)

1. Fonts through `next/font/google`, exposed as CSS variables:
   ```ts
   import { Newsreader, Onest } from "next/font/google";
   const display = Newsreader({ subsets: ["latin"], weight: ["400", "500"], style: ["normal"], variable: "--font-display", axes: ["opsz"] });
   const sans = Onest({ subsets: ["latin"], weight: ["400", "500", "600"], variable: "--font-sans" });
   // <html lang="en" className={`${display.variable} ${sans.variable}`}>
   ```
   If `axes` together with `weight` gives an error, remove `weight` from Newsreader (it is a variable font). Then delete the two `--font-*` lines from `tokens.css` (next/font sets them).
2. Copy `tokens.css` and `components.css` into `app/styles/` and import them at the top of `globals.css`, tokens first:
   ```css
   @import "./styles/tokens.css";
   @import "./styles/components.css";
   ```
3. Put `<body className="sg-root">` so every page gets the base font, colors and focus rings.
4. Icons: `lucide-react`, 2px stroke. 24px in the phone tab bar, 20px in buttons and side navigation, 15px in badges.
5. Copy `assets/logos/*.svg` and `assets/patterns/*.svg` to `public/brand/`.
6. Hostinger: deploy as a Node.js **Web App** from the GitHub repository. Secrets (Supabase, Gemini, PageSpeed, Mollie keys) go in Hostinger's environment variables, never in code.

## Color rules

- Brand: `--broadcast` (primary buttons with white text, lit arches, links, focus). Heat: `--ember` (text on it is always `--ink`), `--ember-strong` for icons and arches on white.
- Grounds: `--paper` behind, `--surface` for cards, `--surface-sunk` for insets.
- Text: `--ink`, `--ink-2` for secondary lines, `--muted` for hints. Colored text uses the `-ink` tokens, never a tint or pastel.
- Signal badges use a `-tint` background with its `-ink` text and a Lucide icon, always with a word.
- The sky-glow gradient (`--sky-1`, `--sky-2`, `--sky-3`) appears only in the brief header, the app icon and the website hero. No other gradients.
- Edges: `--line` for dividers, `--border-strong` for inputs, chips and outline buttons.

## Type

- `--font-display` (Newsreader, weight 500, never bold): headings, company names on cards, big numbers.
- `--font-sans` (Onest): everything else. 400 text, 500 labels, 600 titles and scores.
- Sentence case. No all-caps labels, no exclamation marks, no emoji, no arrow characters in buttons.

## Shape and space

- Radius: `--radius-s` inputs, `--radius-m` lists and bubbles, `--radius-l` cards, `--radius-xl` sheets, `--radius-arch` the top of the brief header, `--radius-pill` buttons, chips, badges, avatars, pins.
- Spacing only from `--space-1` (4px) to `--space-9` (96px).
- Cards lie flat with a 1px `--line` edge. `--shadow-float` only on things that float (tab bar, sheets, menus, pins).
- Touch targets at least 44px.

## Lead score (the arches)

80 and up lights 3 arches, 65 to 79 lights 2, below 65 lights 1. `sg-strength--hot` (Ember) only on the day's top lead. Always show the number.

## Components (`components.css`)

| Class | Use |
| --- | --- |
| `sg-btn` + `--primary` / `--ember` / `--secondary` / `--ghost`, `--small`, `--block` | Buttons. One primary per screen. Ember only for "Send check". |
| `sg-chips`, `sg-chip[aria-pressed]` | Filter chips (add a Lucide chevron-down for dropdown filters) |
| `sg-seg` > `button[aria-pressed]` | Two or three way toggle (Friendly/Formal, Monthly/Yearly) |
| `sg-badge sg-badge--new/hire/slow/stale/growth/bid/won` | Signal badges with a Lucide icon, at most two per lead |
| `sg-strength[data-level=1-3]` (+ `--hot`), `sg-strength__arches`, `sg-strength__score` | Lead score |
| `sg-avatar` (`--l`, `--ember`) | Initials, never photos of prospects |
| `sg-lead` (`__top`, `__name`, `__place`, `__badges`, `__why`, `__foot`) | Top lead card |
| `sg-list` > `sg-row` (`__main`, `__title`, `__sub`, `__chev`) | Lists |
| `sg-toolbar`, `sg-search`, `sg-table-wrap` > `sg-table` (`__name`, `__sub`), `sg-status--*`, `sg-pager` | Desktop leads table |
| `sg-field`, `sg-field__label`, `sg-input`, `sg-field__hint`, `sg-field--error` | Form fields |
| `sg-plan` (`__head`, `__name`, `__price`, `__per`, `__list`) | Plan cards (role radio) |
| `sg-brief` (`__arches`, `__date`, `__big`, `__text`), `sg-brief--wide` | The arch-window brief, once per app (Today / Overview) |
| `sg-timeline` > `sg-timeline__item` (`--change`, `--now`) | Company history |
| `sg-reasons` | Why a lead scored what it did |
| `sg-message`, `sg-message__meta` | A drafted message |
| `sg-check` (`__bar`, `__page`), `sg-pin` (`[aria-current]`, `--resolved`), `sg-note` (`__num`, `__title`, `__text`, `__reply`) | Website check with pinned notes |
| `sg-panel` (`__head`, `__title`, `__sub`, `__body`, `__foot`), `sg-bubble`, `sg-reply`, `sg-run` > `sg-run__step` (`--live`, `--wait`), `sg-composer`, `sg-send` | Ask Signnlo assistant panel |
| `sg-topic` (`__icon`, `__name`, `__pct`), `sg-question` (`__meta`, `__title`), `sg-option[aria-pressed]` | Playbook |
| `sg-progress` > `i` | Progress bar (credits, Playbook) |
| `sg-win` (`__mark`, `__label`, `__amount`), `sg-stats` > `sg-stat` | Win counter and number tiles |
| `sg-board` > `sg-board__col` (`__head`, `__card`, `__name`, `__meta`) | Pipeline board |
| `sg-empty` (`__art`, `__title`, `__text`) | Empty states: say what happens and when, plus one action |
| `sg-section` | Section heading row |
| `sg-appbar` (`__title`), `sg-iconbtn` | Phone top bar and icon buttons (aria-label required) |
| `sg-tabbar` > `sg-tab[aria-current]` | Phone tabs: Today, Scouts, Pipeline, Checks |
| `sg-sidenav` (`__logo`, `__item[aria-current]`, `__label`, `__count`, `__foot`) | Desktop navigation |
| `sg-topbar` (`__logo`, `__links`, `__actions`) | Website header |
| Text: `sg-display-xl`, `sg-display-l`, `sg-display-m`, `sg-heading`, `sg-title`, `sg-body`, `sg-body-s`, `sg-label`, `sg-muted`, `sg-soft`, `sg-link` | Text styles |

## Logo

`assets/logos/` holds three directions: **a** (broadcast arches), **b** (double n), **c** (arch window). Use the one the owner picks; until then use **a**. `*-lockup.svg` on light grounds, `*-lockup-on-broadcast.svg` on a Broadcast banner, `*-mark-ink.svg` for one-color use, `*-app-icon.svg` for the favicon and app icon. The wordmark is Onest 600 (sans serif), already converted to outlines.

## Patterns

`assets/patterns/`: one pattern per screen at most, never behind running text. `hero-sky` for the website hero and phone onboarding, `empty-listening` for empty states, `arch-tile-paper` and `arch-tile-broadcast` for website sections and socials, `ripple` and `crowd` to explain how Signnlo works, `strip` as an email or print border.

## Reference screens (`screens/`)

Phone: welcome (onboarding), today (home), lead (detail with reasons, timeline, message, LinkedIn link), new-scout (plain-English brief, live search), plans ($7/$19/$39 through Mollie), first-day (empty state).
Website: landing-page (desktop and phone): hero with the sky arch and a live lead card, how it works, signals, a free website check form, pricing, questions and a closing Broadcast band. Use `sg-topbar` for its header.
Desktop: overview (dashboard), scout-leads (live results with the Ask Signnlo panel showing each search step), playbook (agency knowledge with questions), website-check (the page a prospect sees).
New pages should look like they belong next to these. Desktop is the main workspace; the phone is the morning companion.

## Copy

American English, "you" to the user. Short sentences, real numbers and dates. Buttons say what happens ("Send check", "Start scout", "Save answer"). Anything Signnlo drafts ends with "Nothing is sent" and a Copy or Open in email action: Signnlo never sends messages for the user.
