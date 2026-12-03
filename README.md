# Eldov BidOS

A workspace for a Nigerian government-procurement business to keep its compliance
documents in date and its bids on time.

It follows the Nigerian public procurement process (Public Procurement Act 2007):
eligibility documents, bid security, sealed submission, public bid opening, award,
performance bond, mobilisation, payment certificates and retention.

- **Several companies**: one workspace for every company you bid through, each with its own documents, bids and "bid-ready" status. Copy a tender to another company in one click.
- **Compliance vault**: CAC, tax clearance, PENCOM, ITF, NSITF, BPP IRR, audited accounts and other certificates per company, with the scanned files stored privately and older versions kept.
- **Bids & tenders**: procuring entity, reference, category (goods, works, services, consultancy), procurement method, pre-bid meeting, site visit, clarification deadline, submission deadline, bid opening and bid validity. Required documents are checked against the bidding company's vault: missing, expired, or expiring before the deadline.
- **Pricing**: supplier quotes (tick the ones you use), tender fee and bid expenses, with the margin on your bid price.
- **Guarantees**: bid security, performance bond and advance payment guarantee, with expiry alerts.
- **Approval and submission**: an admin approves the bid (with a note), then the team records how it was submitted and the receipt number.
- **Bid opening**: record the prices read out to see how far you were from the lowest bid.
- **Contracts**: when a bid is awarded, track milestones, invoices / payment certificates, payments, mobilisation and retention.
- **Suppliers** directory, **printable bid-pack checklist**, and **reports** (win rate, value won, pipeline, money owed, per company and per buyer).
- **Daily email alerts**: documents and guarantees expiring (30, 14, 7, 1 days, on the day, after), bids closing (7, 3, 1 days), and contract milestones falling due. Each alert is sent once.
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
