# Custom journal orders & deployment

## How an order works

1. The customer opens **/create** and chooses a **Personalised Individual Journal** (up to 12 photos of one person) or a **Personalised Couple Journal** (up to 6 photos, each tagged him / her / both of us).
2. They upload photos. Each one is resized in the browser (max 2200 px JPEG), so uploads are small and fast. They see each photo as a colouring sketch in a live preview of their journal.
3. They write their story (names, about, goals, memories, instructions), pick a design, dates, optional extra pages, pencils or not, and a quantity. The price is calculated live from the admin pricing settings.
4. On **Review & submit** they flip through every page, check a summary, enter contact details and agree to the photo policy.
5. Submitting runs three API calls: `POST /api/orders` (details), `POST /api/orders/{ref}/photos` once per photo, then `POST /api/orders/{ref}/submit`. The submit step emails the owner (`ORDER_NOTIFY_EMAIL`) and the customer.
6. The customer gets a private tracking link, `/order/{ref}?t=…`.

## Admin (/admin)

- **Journal orders**: tabs for needs review, in progress, completed, rejected and unfinished uploads.
- **Order detail** shows the photos (streamed privately, downloadable), the story, the instructions and the price. From there the owner can:
  - **Accept** (optionally setting the final total) or **Reject**, with a message that is emailed to the customer.
  - Change the status (being made, completed, and so on) and optionally email the customer.
  - Add private notes. An activity log is kept automatically.
  - **Download PDF**: the print-ready journal (US Letter), generated on the server by headless Chrome from the same templates as the customer preview, at higher portrait resolution. **Open proof** lets the owner adjust sketch detail and line strength before printing.
  - **Print artwork (Gemini)**: generate colouring-book line art from each photo, check it, regenerate with extra instructions, or fall back to the automatic sketch. The PDF uses the artwork wherever it exists.
  - Delete the photos after production, or delete the whole order.
- **Printing prices**: standard prices, the promo on/off switch and promo prices, standard page count, and the price per extra page (leave it empty to price extra pages per order).

## Services needed in production

| Purpose | Service | Environment variables |
|---|---|---|
| Database | Turso (libSQL, SQLite-compatible) | `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` |
| Photo storage (private) | Vercel Blob | `BLOB_READ_WRITE_TOKEN` (added when you connect the store) |
| Email | Gmail (main account, then a backup account), free. Resend is a fallback | `GMAIL_ACCOUNTS`, `ORDER_NOTIFY_EMAIL` (fallback: `RESEND_API_KEY`, `ORDER_EMAIL_FROM`) |
| WhatsApp alerts to the team | CallMeBot, free | `WHATSAPP_ALERTS` |
| AI print artwork | Google Gemini API (AI Studio key, billing on) | `GEMINI_API_KEY` (optional: `GEMINI_IMAGE_MODEL`, `GEMINI_IMAGE_SIZE`) |
| Admin | – | `ADMIN_LOGINS` (one or more `email=hash` entries, separated by `;`), `SESSION_SECRET`, `NEXT_PUBLIC_SITE_URL` |

Gmail sends from the first account in `GMAIL_ACCOUNTS` and tries the next one if Gmail refuses. **Journal orders → Order alerts → Send test** sends a test email and WhatsApp message to the team.

The database tables are created automatically on first request. Locally, without these variables, the site uses `./data/colourmystory.db`, saves photos in `./data/uploads/` and prints emails to the server log.

## Deploy to Vercel

1. Push to GitHub, then import the repository in Vercel.
2. **Storage → Create → Blob**, then connect it to the project.
3. Create a Turso database (`turso db create colorme`, then `turso db tokens create colorme`) and add the URL and token.
4. Add the Resend and admin variables. Set `NEXT_PUBLIC_SITE_URL` to the live domain.
5. Deploy. Then place a test order on the live site, check that both emails arrive, then accept the order and download its PDF from the admin.

## Backups (free)

The live data (orders, customers, early-access sign-ups, survey answers, feedback, messages, visit and cookie stats, prices and settings) is in Turso. Customer photos and print artwork are in Vercel Blob. The backup covers both.

- **Back up now:** `npm run backup`. It copies every table of the live database into one file, `backups/colorme-live-<date-time>.db`, and prints the number of rows in each table. `backups/` is ignored by Git, and the 60 newest backups are kept.
  - It reads `BACKUP_TURSO_URL` and `BACKUP_TURSO_TOKEN` from `.env.local` (the same values as `TURSO_DATABASE_URL` / `TURSO_AUTH_TOKEN` on Vercel). These names are different on purpose: `npm run dev` never connects to the live database.
  - With `BACKUP_BLOB_TOKEN` in `.env.local` (the live `BLOB_READ_WRITE_TOKEN`, under its own name for the same reason), it also:
    - downloads every photo and artwork file that isn't in `backups/photos/` yet. Files are never deleted there, so a photo removed from the site stays backed up.
    - uploads the database file to the private Blob store under `backups/db/` (newest 30 kept), so a copy exists off this computer.
  - Skip either with `--no-photos` / `--no-upload`. `npm run backup -- --local` backs up the local development database instead.
- **Every day, automatically:** `powershell -ExecutionPolicy Bypass -File scripts\schedule-backup.ps1` adds a Windows scheduled task that backs up at 21:00, or as soon as the computer is next on. Each run is logged in `backups/backup.log`. Remove it with `-Remove`. This runs on this computer because it is free, needs no new accounts, and keeps the database token off GitHub. The database is kept in three places: Turso, this computer and Vercel Blob. The photos are kept in two: Blob and this computer. So losing any one of them loses nothing.
- **Look inside a backup:** open the `.db` file in DB Browser for SQLite (free), or restore it locally: `npm run restore -- backups/colorme-live-<date-time>.db`. This replaces `data/colourmystory.db` and keeps the old file as `.before-restore-<time>`. Then `npm run dev` shows that data in `/admin`.
- **Restore the live site:** `npm run restore -- backups/colorme-live-<date-time>.db --live --confirm=REPLACE-LIVE`. It backs up the current live data first. Then, in one transaction, it replaces every table in the backup with the backup's rows. If anything fails, nothing changes.
- **Restore photos:** `npm run restore:photos` lists the backed-up files that are missing from the live store. `npm run restore:photos -- --upload` puts them back under their original names, so the orders' links work again. It never overwrites a file.
- **New computer, or this one is lost:** put `BACKUP_BLOB_TOKEN`, `BACKUP_TURSO_URL` and `BACKUP_TURSO_TOKEN` in `.env.local` (values from Vercel → Settings → Environment Variables). Run `npm run restore:photos -- --download-latest` to fetch the newest database copy, then restore it as above.
