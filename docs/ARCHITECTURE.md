# Eldov BidOS Architecture

## Current Architecture

Eldov BidOS is currently a single Next.js frontend app in an npm workspace. It
is an interactive prototype, not a production system.

- Frontend: Next.js App Router under `apps/web/src/app`.
- Workspace: root `package.json` uses npm workspaces for `apps/*` and
  `packages/*`. Active workspaces: `apps/web` (Next.js app), `apps/alerts`
  (Azure Functions expiry alerts) and `packages/compliance-rules` (shared pure
  expiry rules).
- UI system: Tailwind CSS, shadcn/ui-style components, lucide-react icons and
  repository-specific Eldov visual conventions.
- Data access: `apps/web/src/lib/data/repository.ts` defines async
  `OpportunityRepository`, `ComplianceDocumentRepository`, `SupplierRepository`
  and `ContractRepository` contracts plus snapshot subscriptions for React.
- Active backend: `apps/web/src/lib/data/active-repository.ts` selects the
  localStorage implementation by default, or the HTTP repository when
  `NEXT_PUBLIC_DATA_SOURCE=api`. It is the only backend swap point.
- Demo persistence: `apps/web/src/lib/demo-opportunity-store.ts` and
  `apps/web/src/lib/demo-compliance-store.ts` write to browser `localStorage`.
- Seed data: `apps/web/src/lib/mock-data.ts` holds the demo tender records and
  the bundled Rivers State intake review.
- Pure domain rules: assessment scoring, compliance matching, stage
  transitions and submission readiness are plain TypeScript modules with no
  React or browser imports. Compliance expiry rules live in the shared
  `packages/compliance-rules` workspace package, used by `apps/web` and
  `apps/alerts`.
- Configuration: public runtime values come from validated environment
  variables in `apps/web/src/lib/env.ts`; see `apps/web/.env.example`.
- File workflows: metadata-only local file selections and one bundled public
  demo tender image.
- Database: PostgreSQL through Drizzle ORM and node-postgres (`pg`), with
  versioned SQL migrations in `apps/web/drizzle/`.
- Authentication: Auth.js (NextAuth v5) with the Google provider, JWT sessions
  and an email allow-list. `apps/web/src/proxy.ts` intercepts every request and
  `apps/web/src/auth.ts` holds the provider and allow-list `signIn` callback.
- Tests: Vitest + React Testing Library under `apps/web/src`, plus PGlite
  (in-process Postgres) for the migrations, database repository and API
  handlers, including the supplier, contract and archive paths.
  `apps/alerts` and `packages/compliance-rules` have their own Vitest suites;
  the alerts database query test also runs on PGlite.
- Administrator area: a server-only `ADMIN_EMAILS` allow-list gates
  `/administration` and `/api/admin/*`, and write routes append rows to the
  `audit_events` table. Administrator exports stream CSV from the same tables.
  The administrator check is not a role model and there is still no organization
  scoping.
- Still absent: roles, organization scoping, private storage, cloud
  infrastructure, container definitions and CI/CD pipelines. The project owner
  manages containers, CI/CD and Terraform separately.

## Current Data Flow

```mermaid
flowchart LR
  User[Bid team user] --> UI[Next.js App Router UI]
  UI --> Hooks[Data hooks: useOpportunities / useComplianceDocuments]
  Hooks --> Contract[Repository contract]
  Contract --> LocalRepo[localStorage repositories]
  LocalRepo --> Store[demo opportunity and compliance stores]
  Store --> BrowserLocalStorage[(Browser localStorage)]
  UI --> Rules[Pure domain rules]
  Contract --> Seed[mock-data.ts seed records]
  UI --> PublicDemoDoc[public demo tender image]
```

## PostgreSQL Data Layer (Build Status: Built)

> **Authentication is built.** Every API route requires an Auth.js session from
> an allow-listed Google account. Authorization is still only the email
> allow-list: there are no roles or organization scopes.

The shared backend is built inside the same Next.js app:

- Schema: `apps/web/src/lib/db/schema.ts`.
- Connection: `apps/web/src/lib/db/client.ts` reads the server-only
  `DATABASE_URL`. `DATABASE_SSL=true` turns on TLS for Azure Database for
  PostgreSQL. Certificates are verified by default; load a private CA with
  `NODE_EXTRA_CA_CERTS` rather than disabling verification. No `NEXT_PUBLIC_*`
  variable ever holds the connection string.
- Repository functions: `apps/web/src/lib/db/repository.ts`.
- API contracts and handlers: `apps/web/src/lib/api/` and
  `apps/web/src/app/api/`.
- HTTP data repository: `apps/web/src/lib/data/http-repository.ts` implements the
  existing `OpportunityRepository` and `ComplianceDocumentRepository` contracts.
  Screens and hooks do not change when API mode is selected.
- Seed: `npm run db:seed --workspace=web` inserts the demo records only into empty
  tables.

### Schema choice: normal columns plus JSONB

Fields that the product filters, sorts or reports on are normal columns with
indexes: opportunity id, title, stage, deadline, owner, status, readiness and the
server-owned created/updated timestamps. Compliance documents keep document type,
expiry date and status as normal columns as well.

The nested workflow documents are JSONB columns on the opportunity row: intake
review, compliance review, assessment (items, decision, tasks) and submission
(approvals, checklist, recorded receipt).

The trade-off: the app reads and writes each workflow document as one unit, and
the shapes change often during product work. JSONB keeps a workflow write atomic,
reduces table count and lets the API replace one document without a wide join.
The cost is that Postgres cannot enforce the internal shape, cannot cheaply index
or aggregate most nested fields, and a partial edit rewrites the whole document.
Zod validates every request body, and the hot top-level fields stay in columns so
list and deadline queries remain indexed. If nested reporting or concurrent
partial edits become important, promote tasks and approvals to their own tables
and keep JSONB for free-form notes.

Server timestamps (`created_at`, `updated_at`) are timestamptz. The domain records
keep their existing `lastUpdated`, `createdAt` and `issueDate` strings so the UI
contract does not change.

### Supplier, contract and milestone tables

Round 2 adds four tables in migration `0001_fine_patch.sql`:

- `suppliers` keeps the supplier fields in normal columns. `status` is `active`
  or `inactive`; deactivation is a status change, not a delete, so links and
  history stay readable. `rating` is a nullable integer from 1 to 5.
- `opportunity_suppliers` is the join table. Its primary key is the pair
  `(opportunity_id, supplier_id)`, with foreign keys to both tables and cascade
  delete. Linking is idempotent.
- `contracts` stores the optional `opportunity_id`, agency, contract number,
  title, value, currency, start and end dates and status. Archived opportunities
  keep their row, so the link stays valid; a removed opportunity sets the link to
  null.
- `contract_milestones` stores one row per payment milestone, with a foreign key
  to the contract and `on delete cascade`. A contract is written with its
  milestones in one request; the API replaces the contract and reconciles the
  milestone rows in one transaction.

### Money: integer minor units

`contracts.value_minor` and `contract_milestones.amount_minor` are `bigint`
columns that hold an integer number of kobo for NGN, or the minor unit of
another currency. `1234567` means NGN 12,345.67.

The reason: money is added, subtracted and compared, and floating-point
`double` values cannot represent most decimal amounts exactly. Integer minor
units make totals exact and keep `paid + outstanding = total` true without
rounding. The API and the forms parse a major-unit string such as
`1,250,000.50` into minor units by splitting the string
(`parseMoneyToMinor`), so no floating-point value is created on the way in. The
UI formats minor units back to a grouped string with integer division.

The range is safe: JavaScript represents every integer up to 2^53 - 1, about
NGN 90 trillion in kobo, and the Zod contract rejects values above that.
Opportunity estimated values still use the older `double precision` column; they
are display estimates, not accounting totals, and moving them is future work.

### Archived opportunities

Archive is a soft delete: the row keeps `status = 'archived'` and its JSONB
workflow documents. `GET /api/opportunities?status=archived` returns archived
records, and `POST /api/opportunities/[id]/restore` sets one active again. The
UI asks for confirmation before archiving and shows an Active/Archived view on
the opportunities page.

## Authentication And Authorization (Build Status: Built)

Auth.js (NextAuth v5) authenticates users with the Google provider. The session
is a JWT in an encrypted cookie, so the database needs no user, account or
session tables. `apps/web/src/auth.ts` configures the provider and the `signIn`
callback, which accepts only verified Google emails present in
`ALLOWED_EMAILS` (comma-separated, case-insensitive, fail closed when empty).

`apps/web/src/proxy.ts` (Next.js 16 request interception, formerly
`middleware.ts`) protects every page and API route. Anonymous page requests
redirect to `/sign-in`; anonymous API requests return 401 JSON. `/api/health`,
`/api/auth/*`, `/sign-in`, `/access-denied` and static assets are public. Every
protected route handler also calls `requireApiSession`, and the protected route
layout calls `auth()` again, so proxy coverage is never the only control.

Authorization is the email allow-list plus the administrator allow-list
described below. Roles, organization ownership and tenant isolation are NOT
BUILT.

## Administrator Access And Audit Trail (Build Status: Built)

Round 3 adds a second, independent email allow-list for administration. It is
not a role model.

- `ADMIN_EMAILS` is server-only, comma-separated and case-insensitive. Missing
  or empty means nobody is an administrator (fail closed). An administrator
  must also be on `ALLOWED_EMAILS`; the allow-list checks always run first.
- `apps/web/src/lib/auth/admin.ts` owns the rule. `proxy.ts` adds the
  administrator check to the request policy: a signed-in non-admin gets a
  redirect to `/access-denied` for `/administration` and a 403 JSON response
  for `/api/admin/*`. Every admin route handler calls
  `requireAdminApiSession` or `requireAdminApiActor`, and the administration
  page calls `auth()` and the admin rule again. The nav item is filtered by
  `getVisibleNavigationItems`.
- `audit_events` (migration `0002_audit_events.sql`) is append-only in the
  application: `id`, `occurred_at`, `actor_email`, `action`, `entity_type`,
  `entity_id`, `entity_label` and `summary`, with indexes on the timestamp,
  entity type and actor email. Existing tables are unchanged.
- Every write API handler records one event in the same request with the
  signed-in email from `requireApiActor`. Actions: create, update, archive,
  restore, delete, deactivate, link, unlink, status-change and export. A stage
  or status change uses `status-change`. A contract replace also records new,
  removed and status-changed milestones. Rows hold short labels and summaries
  only, never request bodies, secrets, tokens or document contents. A failed
  audit insert does not fail the business write.
- `GET /api/admin/audit-events` filters by entity type, actor email and a
  date range, and paginates (20 rows by default, 100 maximum).
- `GET /api/admin/exports/[dataset]` returns CSV for opportunities (active and
  archived), compliance documents, suppliers, contracts and contract
  milestones. The CSV builders in `apps/web/src/lib/admin/csv.ts` use RFC 4180
  escaping, neutralise spreadsheet formula prefixes, write dates as
  `yyyy-mm-dd` and write contract money in major units with its currency. Each
  download records one export event.
- `GET /api/admin/system-status` returns the shared database health check, the
  applied migration count from `drizzle.__drizzle_migrations`, the optional
  `APP_VERSION` value (`unknown` when missing), and the active data source. It
  never returns a host, user, connection string or error text.

The administrator pages are available only when the app has a shared database.
In local demo mode the Activity, Data export and System status tabs show a
clear unavailable message.

### Build-time versus runtime

`NEXT_PUBLIC_*` values are inlined into the browser bundle at build time. A
production image must be built with `NEXT_PUBLIC_DATA_SOURCE=api`; setting that
variable only when the container starts leaves the bundle on localStorage. The server-only variables (`DATABASE_URL`, `DATABASE_SSL`,
`DATABASE_SSL_REJECT_UNAUTHORIZED`, `RUN_MIGRATIONS_ON_START`, `AUTH_SECRET`,
`AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`, `AUTH_TRUST_HOST`, `ALLOWED_EMAILS`,
`ADMIN_EMAILS`, `APP_VERSION`) are read at runtime.

### Migrations

- drizzle-kit generates versioned SQL into `apps/web/drizzle/`; the SQL and
  `meta/` journal are committed.
- `apps/web/src/instrumentation.ts` runs pending migrations on the Node.js
  runtime only, when `RUN_MIGRATIONS_ON_START=true`.
- The runner takes a Postgres advisory lock before it migrates. A second replica
  waits, then sees the applied journal and skips the finished SQL.
- `next.config.ts` keeps `output: "standalone"` and `outputFileTracingRoot`, and
  adds `outputFileTracingIncludes` so the SQL folder ships in the standalone
  output.

## In-App Workspace Notifications (Build Status: Built)

The header bell computes alerts on the client from current records. The rules
live in `apps/web/src/lib/workspace-notifications.ts` and use the shared
date-only helpers in `apps/web/src/lib/date-only.ts`.

Every day count comes from `getCalendarDayDifference` in
`packages/compliance-rules`. It compares calendar dates at UTC midnight, so a
daylight saving change cannot add or remove a day. `npm run test:tz` runs the
suite under `America/Toronto`, `Africa/Lagos` and `UTC`:

- Compliance documents that are expired or expire within 30 days.
- Active opportunity deadlines within 7 days, overdue deadlines included, and
  opportunities in `Awaiting Approval`.
- Active contracts that end within 30 days.
- Unpaid contract milestones (pending or invoiced) that are overdue or due within
  7 days.

Alerts are sorted critical, warning, info, then by due date and title. These are
in-app alerts only; no notification service is deployed.

## Compliance Expiry Alerts (Build Status: Built)

`apps/alerts` is an Azure Functions app on the Node.js v4 programming model,
written in TypeScript. The code, packaging and tests are in this repository.
No Azure Function App is created by this repository: deployment,
containerization and Terraform are managed separately by the project owner.
Azure Functions packaging targets Flex Consumption.

- `dailyExpiryAlert` is a timer trigger. The schedule is the app setting
  `ALERT_SCHEDULE` (default `0 0 12 * * *` = 12:00 UTC, 07:00 Toronto in
  winter).
- `runExpiryAlertNow` is an HTTP POST trigger with `authLevel: "function"`.
  It runs the same job immediately. The response contains counts and status
  flags only, never document details or email addresses.
- The job reads `compliance_documents` with one read-only `select` through
  `pg`. It does not write and does not run migrations.
- `packages/compliance-rules` is the single source of truth for the expiry
  windows. Both apps import it, so the dashboard and the email agree on the
  expired, 7, 14 and 30 day buckets.
- Each document with an expiry date goes into exactly one group: expired,
  within 7 days (0-7), within 14 days (8-14) or within 30 days (15-30).
  Documents without an expiry date, or further than 30 days away, are not in
  the email.
- One summary email goes out through Azure Communication Services Email
  (`@azure/communication-email`) with an HTML body and a plain-text body. Each
  document shows its name, type, expiry date and days left, and the message
  links to `<APP_URL>/compliance`.
- Settings are validated with Zod. Missing database settings stop the run.
  Missing ACS, sender or recipient settings fail closed: the job logs a clear
  error and does not send. Logs never contain the connection string, secrets
  or full email addresses.
- `npm run build --workspace=alerts` compiles to `apps/alerts/dist`.
  `npm run package --workspace=alerts` writes the self-contained deploy folder
  `apps/alerts/dist-package/` with `host.json`, `package.json`, `dist` and
  production `node_modules`, including the shared package.

```mermaid
flowchart LR
  Timer[Timer dailyExpiryAlert] --> Job[Expiry alert job]
  Http[POST runExpiryAlertNow] --> Job
  Job --> Settings[Zod settings]
  Job --> Read[Read-only SQL]
  Read --> Postgres[(compliance_documents)]
  Job --> Rules[compliance-rules]
  Job --> ACS[Azure Communication Services email]
  Web[Next.js app] --> Rules
```

## API Data Flow (API mode)

```mermaid
flowchart LR
  User[Bid team user] --> UI[Next.js App Router UI]
  UI --> Hooks[Data hooks]
  Hooks --> Contract[Repository contract]
  Contract --> HttpRepo[HTTP repository]
  HttpRepo --> Routes[App Router API routes]
  Routes --> Zod[Zod request validation]
  Routes --> DbRepo[Drizzle repository functions]
  DbRepo --> Postgres[(PostgreSQL)]
  Start[Startup instrumentation] --> Lock[Advisory lock]
  Lock --> Migrate[Apply SQL migrations]
  Migrate --> Postgres
```

## Planned Production Architecture

> **STATUS: PLANNED, NOT BUILT.** No container definitions, Azure resources,
> Terraform code, GitHub Actions workflows or production services exist in this
> repository. This section describes the target design only. Containerization,
> CI/CD and infrastructure are implemented separately by the project owner.

The planned architecture is a cost-conscious Azure modular monolith before any
microservice split.

- **Azure Container Apps** hosts the Next.js application and the back-end HTTP
  API as one deployed application boundary.
- **Azure Container Registry** stores the container images that Container Apps
  deploys.
- **Azure Database for PostgreSQL Flexible Server** is the shared source of
  truth for organizations, opportunities, intake reviews, compliance records,
  assessments, tasks, approvals, checklists, submissions and audit events.
- **Private Azure Blob Storage** stores tender documents, compliance evidence,
  receipts, photographs and derived processing artifacts. Containers are
  private; access uses time-limited SAS URLs or managed identity.
- **Microsoft Entra External ID** provides authentication, user accounts and
  role or group claims.
- **Azure Key Vault** stores application secrets and certificates. Workloads use
  managed identity; secrets are never committed to source control.
- **Azure Functions timer trigger** runs scheduled document-expiry checks.
  The function app code is built in `apps/alerts`; its Azure deployment is
  planned and managed separately. **Azure Communication Services** sends the
  resulting email alerts.
- **Azure AI Document Intelligence** performs OCR on tender documents.
  **Azure OpenAI** produces structured draft tender fields. A human must review
  and confirm extracted values before they become trusted workflow data.
- **Application Insights and Log Analytics** provide traces, logs, metrics,
  dashboards and alerts.
- **Terraform** manages the Azure infrastructure as code.
- **GitHub Actions with OIDC** builds, tests and deploys without long-lived cloud
  credentials.

## Planned Diagram

```mermaid
flowchart TB
  User[Authenticated Eldov user] --> ContainerApp[Next.js app on Azure Container Apps]
  ContainerApp --> Entra[Microsoft Entra External ID]
  ContainerApp --> Api[Back-end HTTP API on Container Apps]
  Api --> Postgres[(Azure Database for PostgreSQL Flexible Server)]
  Api --> Blob[(Private Azure Blob Storage)]
  Api --> Functions[Azure Functions]
  Functions --> DocIntel[Azure AI Document Intelligence]
  Functions --> OpenAI[Azure OpenAI structured extraction]
  Functions --> Blob
  Functions --> Postgres
  Functions --> ACS[Azure Communication Services email]
  Api --> KeyVault[Azure Key Vault]
  ContainerApp --> KeyVault
  Api --> AppInsights[Application Insights / Log Analytics]
  Functions --> AppInsights
  ACR[Azure Container Registry] --> ContainerApp
  ACR --> Functions
  GitHub[GitHub Actions with OIDC] --> ACR
  GitHub --> TerraformApp[Terraform]
  TerraformApp --> ContainerApp
  TerraformApp --> Postgres
  TerraformApp --> Blob
  TerraformApp --> KeyVault
```

## Architecture Principles

- Modular monolith before microservices: keep domain modules together until
  scaling pressure proves a split is needed.
- One source of truth: production data belongs in PostgreSQL, not duplicated
  across browser stores, route fixtures and API state.
- One data-access boundary: the UI depends on repository interfaces, not on a
  specific storage backend. The current localStorage implementation can be
  replaced by an HTTP implementation without changing screens.
- Explicit domain state transitions: opportunity stages, intake completion,
  compliance completion, assessment decisions, approval gates, readiness and
  submission recording must be modeled and validated server-side. The current
  pure transition rules are the starting point.
- Server-side authorization: UI permissions are helpful but never sufficient.
- Human review of AI extraction: OCR and AI outputs are draft evidence until a
  human confirms them.
- Asynchronous document processing: OCR, extraction and derived artifacts run
  outside the request path with retry and failure states.
- Auditability: material production actions must create durable audit events.
- Tenant-ready organization scoping: every persisted business record must belong
  to an organization.
- Least privilege: managed identities, Key Vault access policies, Blob
  container permissions and database roles must be narrow by default.
- Infrastructure as code: all Azure resources are managed with Terraform,
  reviewed and deployed through controlled workflows.
- Cost-conscious Azure usage: avoid unnecessary paid resources, keep
  development environments lightweight and monitor usage.

## Current To Planned Migration Notes

- The HTTP implementations of `OpportunityRepository` and
  `ComplianceDocumentRepository` exist; `active-repository.ts` selects them with
  `NEXT_PUBLIC_DATA_SOURCE=api`. Screens and hooks stay unchanged.
- Move validation and transition rules from the demo stores into shared domain
  modules used by API handlers. The pure modules in `apps/web/src/lib` are the
  first step.
- Add organization ownership and server-side authorization to every record.
- Convert metadata-only file fields into private Blob-backed document records.
- Add audit events before AI extraction, so extracted and confirmed values can
  be traced.
- The expiry rules now live in the shared, UI-independent
  `packages/compliance-rules` package and are used by both `apps/web` and
  `apps/alerts`. The alert function app is packaged but not deployed from this
  repository.
- Keep the localStorage workflow available only for explicit demo mode once
  production persistence exists.
