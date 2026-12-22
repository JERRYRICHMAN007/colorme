# Color Me: market-validation website

A personalised journal brand in development. This website introduces the 2027 journal, lets people explore real sample pages, and collects the evidence needed to decide what to build and what to charge: surveys, price tests, early-access sign-ups, feedback and anonymous analytics, all viewable in a private founder dashboard.

> **Status:** pre-launch research site. Nothing is for sale. No payments, no checkout, no fabricated reviews or numbers.

---

## What's inside

| Page | Path | Purpose |
|---|---|---|
| Home | `/` | Brand story, sample pages, how it works, year-end review demo, feature status, early access, FAQ |
| **Create your journal** | `/create` | Visitors choose one of 7 designs, add up to 13 photos (turned into colouring sketches **on their device**, never uploaded), personalise names, title, word of the year and dates, flip through a full preview (cover, dedication, year at a glance, 12 months, review, letter, back cover), see it "coloured in", print/save it as a PDF and **book** it. No payment. |
| Explore the journal | `/explore` | Interactive page viewer (21 pages from the 2027 journal PDF), each labelled confirmed / in development / concept |
| Personalise | `/personalise` | How photo → colouring-sketch works, plus a **private on-device** photo-to-sketch preview (nothing uploaded) |
| Editions & pricing | `/editions` | 5 editions under consideration with yes / maybe / no price tests in GH₵ or $ and a "most wanted" vote |
| Help us create | `/help-us-create` | 15-question mobile-friendly survey (skippable non-essentials, randomised price test) |
| Early access | `/early-access` | Registration with explicit email consent and a personal referral link |
| Community | `/community` | Feedback form; approved public feedback; separate (empty) verified-review section |
| About, Contact & FAQ | `/about`, `/contact` | Brand story, contact form, policies |
| Policies | `/privacy`, `/photo-policy`, `/terms` | Working drafts: have them reviewed before sales begin |
| Founder dashboard | `/admin` | Private: overview, research, responses, sign-ups, feedback moderation, messages, weekly report, content editor |

## Tech stack (chosen to be cheap and simple)

- **Next.js 15** (React, TypeScript): pages, API routes and dashboard in one app.
- **SQLite** through Node's built-in `node:sqlite`: one file database, no database server, nothing extra to pay for. Needs **Node 22.13+** (built and tested on Node 24).
- **No third-party trackers or paid services.** First-party analytics, built-in spam protection, CSV exports.

---

## Run it on your computer

```bash
npm install
npm run dev          # http://localhost:3000
```

`.env.local` already holds a **local-only** admin login (see the comment at the top of that file). Sign in at <http://localhost:3000/admin>.

To set your own password:

```bash
npm run admin:hash -- "a long passphrase you will remember"
```

Copy the printed `ADMIN_PASSWORD_HASH` and `SESSION_SECRET` into `.env.local` (or your host's environment settings), then restart.

## Managing the website (no code needed)

Sign in at `/admin`, then:

- **Edit content**: change prices being tested, confirmed prices, editions, feature status, survey questions, FAQ, contact email, WhatsApp number and social links. Changes are live as soon as you press Save. If something breaks, press "Restore defaults".
  - To confirm a price, set `confirmedPrice` for that edition (e.g. `{"GHS": 450, "USD": null}`). The price test for that edition stops and the confirmed price shows instead.
  - Keep survey question `id`s the same when editing wording, so old and new answers stay comparable.
- **Journal bookings**: every booking from `/create` with its reference (e.g. `CM-7K3P9A`), contact details, edition, quantity, occasion and the chosen design. Mark each as contacted, confirmed or cancelled. Nobody has paid: contact them to agree price and delivery, then arrange a **secure way for them to send their photos** (the website never receives photos). Download as CSV.
- **Feedback & reviews**: approve, reject or mark spam. Only feedback where the person ticked "you may show my feedback" can be approved. Add **verified** reviews only for real customers with a real order reference.
- **Early access**: list of sign-ups. Download the CSV and only email people with `marketing_consent = 1`. Add each person's unsubscribe link: `https://your-domain/unsubscribe?token=<unsubscribe_token>`.
- **Weekly report**: answers the 7 validation questions for any week, compares with the week before, and suggests next steps. Use "Print / save PDF".
- **Filters + Download CSV** on every data page (date range, country, format preference).

## Journal designs

The 7 designs (colours, frame, ornaments, fonts) live in `src/content/themes.ts`, and the page layouts in `src/components/builder/BuiltJournal.tsx`. Add a design by copying an entry in `THEMES`. Monthly themes and affirmations are in the same file.

## Analytics & A/B tests

- Tracked events: page views, journal-builder use (started, design chosen, photos added (count only), preview opened, coloured view, print), bookings, sample-page flips, demo use, survey start/complete, early-access sign-ups, price responses, edition votes, contact and feedback submissions, call-to-action and share clicks.
- **Unique visitors** use a cookieless hash that changes daily (no IP stored). **Returning visitors** are only counted for people who click "Yes" on the privacy banner.
- **Country from visits** appears once hosted behind Cloudflare or Vercel (they supply the country header). Until then, the dashboard also shows countries people selected in forms.
- **Experiments** are configured under Edit content → `experiments`. `hero_visual` (portrait cover vs planning page) is running; `hero_headline` is off so only one variable changes at a time. Results are on the Overview page.
- **Price tests**: each visitor is randomly assigned one price per edition and keeps it (Gabor-Granger method). Compare "would buy" rates across prices in Market research.

## Deploying (when you're ready; nothing has been purchased or set up)

The app needs a server that keeps the database file between restarts. Good low-cost options:

1. **A small VPS** (e.g. a ~$5–6/month Linux server): `npm ci && npm run build && npm start`, behind Caddy or Nginx for HTTPS. Add a daily `npm run backup` cron job and copy `backups/` off the server.
2. **Render / Railway / Fly.io** with a **persistent disk/volume** mounted at `./data` (set `DATABASE_PATH`).
3. Put **Cloudflare** (free) in front for HTTPS, caching, DDoS protection and visitor-country data.

> Serverless hosts without a persistent disk (plain Vercel/Netlify) will lose the SQLite file. If you want those, move the data layer (`src/lib/db.ts` + `src/lib/stats.ts`) to a hosted Postgres such as Neon or Supabase (free tiers).

Production environment variables: see `.env.example`. **Always** set `ADMIN_LOGINS` (one or more `email=hash` entries, separated by `;`), `SESSION_SECRET` and `NEXT_PUBLIC_SITE_URL`.

Notes for production:
- Rate limiting is per server instance and uses the `X-Forwarded-For` header, so run behind a proxy (Cloudflare/Nginx) that sets it.
- If spam becomes a problem, add Cloudflare Turnstile (free) to the forms.
- Register with Ghana's **Data Protection Commission** before collecting data at scale, and fill in the `[DATE]` and business details placeholders in the policies.

## Backups

```bash
npm run backup       # writes backups/colourmystory-<timestamp>.db, keeps the latest 30
```

## Project structure

```
src/
  app/(site)/        public pages
  app/admin/         founder dashboard (protected by middleware + server checks)
  app/api/           form, analytics and admin endpoints
  components/        UI (journal viewer, survey, sketch demo, forms…)
  content/defaults.ts  default editable content (prices, survey, FAQ, experiments)
  lib/               db, content, security, analytics, stats
public/images/       journal pages extracted from the 2027 journal PDF + brand artwork
docs/                launch plan, monetisation roadmap, weekly report template
scripts/             password hashing, backups
```

## Before going public: checklist

- [ ] Confirm everyone pictured in the sample images (cover couple and monthly portraits) has given written permission for their likeness to be used publicly.
- [ ] Decide on the final brand name: the site uses **Color Me**, while some artwork says **"Color Me" / "Color Me Love Journal"**.
- [ ] Replace placeholders in Edit content → `site`: email, WhatsApp, social links, site URL.
- [ ] Fill `[DATE]`, business name/address and DPC registration in the policies; have them reviewed.
- [ ] Set a strong admin password and `SESSION_SECRET` on the server.
- [ ] Set up daily backups.

## Orders, admin and deployment

See [docs/orders-and-deployment.md](docs/orders-and-deployment.md) for the custom journal order flow, the admin review process, PDF proofs and the Vercel setup.

