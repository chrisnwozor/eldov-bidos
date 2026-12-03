# Eldov BidOS

A workspace for a Nigerian government-procurement business to keep its compliance
documents in date and its bids on time.

- **Compliance vault**: CAC, tax clearance, PENCOM, ITF, NSITF, BPP IRR and other certificates, with the scanned files stored privately and older versions kept.
- **Expiry alerts**: a daily email lists documents expiring in 30, 14, 7 and 1 days, on the day, and once they've expired. Each alert is sent once.
- **Bids & tenders**: deadlines, stages, value in naira, tasks, and the list of documents each tender requires, linked to the vault. A bid shows which documents are missing, expired, or will expire before the deadline.
- **Deadline reminders**: the same daily email reminds about bids closing in 7, 3 and 1 days.
- **Users and roles**: admin, member (edit) and viewer (read-only). Temporary passwords must be changed on first sign-in.
- **Activity log** of who changed what.

The app lives in [`apps/web`](apps/web). The AWS deployment is planned in
[`docs/AWS_DEPLOYMENT_PLAN.md`](docs/AWS_DEPLOYMENT_PLAN.md) and is not built yet.

## Tech

Next.js 16 (App Router, server actions) · TypeScript · PostgreSQL with Drizzle ORM ·
Zod validation · Tailwind CSS · bcrypt + signed session cookies · AWS SDK (S3, SES) ·
Vitest · Docker · GitHub Actions.

## Run it locally

Needs Node 22 and Docker (for PostgreSQL).

```bash
cd apps/web
docker compose up -d          # PostgreSQL on localhost:5432
cp .env.example .env.local    # then fill AUTH_SECRET and CRON_SECRET
npm install
npm run db:migrate
npm run db:seed -- --demo     # admin@eldov.local / ChangeMe-12345 + sample data
npm run dev                   # http://localhost:3000
```

Without `--demo` you get an empty system. On a brand-new database with no users,
open `/setup` to create the first administrator instead of seeding.

## Useful commands (in `apps/web`)

| Command | What it does |
|---|---|
| `npm run dev` | Development server |
| `npm run lint` / `npm run typecheck` / `npm test` | Checks |
| `npm run build` | Production build |
| `npm run db:generate` | Create a migration after changing `src/db/schema.ts` |
| `npm run db:migrate` | Apply migrations |
| `npm run job:alerts` | Run the daily alert job now (`-- --dry` to preview) |

## Configuration

All settings are environment variables; see [`apps/web/.env.example`](apps/web/.env.example).
Locally, files go to `.data/uploads` and emails are printed to the terminal.
In AWS, set `STORAGE_DRIVER=s3` and `EMAIL_DRIVER=ses` and give the container an IAM role.

## Security notes

- Passwords are hashed with bcrypt. Sessions are signed, HTTP-only cookies and are checked against the database on every request, so deactivating a user or changing a password signs them out.
- Failed sign-ins are rate-limited per email.
- Uploaded files are checked for type and size (by contents, not just the extension) and are only downloadable by signed-in users.
- Money is stored in kobo (integers), not floating point.
- The alert job endpoint requires a secret bearer token.
