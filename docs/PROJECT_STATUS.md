# Eldov BidOS Project Status

Last inspected: 2026-12-11

## Product Purpose

Eldov BidOS is a bid-operations workspace for Nigerian government procurement.
The current app helps a bid team track tender opportunities, intake a tender
document, manage statutory compliance evidence, match tender eligibility
requirements against the compliance vault, assess bid viability, coordinate
preparation tasks, collect approvals, and record submission metadata.

The application is still an interactive prototype. A shared PostgreSQL backend
and an HTTP API now exist, and API mode is implemented. **Authentication is
BUILT** with Google sign-in through Auth.js and JWT sessions. **Authorization is
an email allow-list only: there are no roles.** Private cloud file storage is
NOT BUILT. The default data source remains the browser demo store.

## Current Branch And Repository Structure

Current branch: `feat/round3-administration`

- `apps/web/` - the Next.js application.
- `apps/alerts/` - the Azure Functions app that sends the daily compliance
  expiry email.
- `packages/compliance-rules/` - pure compliance expiry rules shared by
  `apps/web` and `apps/alerts`.
- `apps/web/src/auth.ts` - Auth.js (NextAuth v5) configuration, Google provider
  and the allow-list `signIn` callback.
- `apps/web/src/proxy.ts` - Next.js 16 request interception (formerly
  middleware). Every page and API route needs a session, except public paths.
- `apps/web/src/app/(app)/` - protected pages rendered inside the application
  shell.
- `apps/web/src/app/(auth)/` - public sign-in and access-denied pages.
- `apps/web/src/app/api/auth/[...nextauth]/route.ts` - Auth.js route handler.
- `apps/web/src/lib/auth/` - pure allow-list and proxy request-policy rules.
- `apps/web/src/app/` - Next.js App Router routes.
- `apps/web/src/components/` - layout, dashboard, opportunities, compliance and
  shadcn/ui-style components.
- `apps/web/src/lib/` - demo stores, seed data, pure domain rules, navigation and
  utilities. `suppliers.ts` and `contracts.ts` hold the supplier, contract and
  integer-minor-unit money rules.
- `apps/web/src/components/suppliers/` and `components/contracts/` - supplier and
  contract lists, dialogs and detail views.
- `apps/web/src/lib/data/` - data-access contract, local and HTTP repository
  implementations, selectors and React hooks. This is the UI's only data boundary.
- `apps/web/src/lib/db/` - Drizzle schema, PostgreSQL client, startup migrations
  and database repository functions.
- `apps/web/src/lib/api/` - Zod API contracts and request handlers.
- `apps/web/src/lib/admin/` - administrator export datasets, CSV builders and
  system status. `apps/web/src/lib/audit-log.ts` holds the audit action and
  entity vocabulary plus the activity query contract.
- `apps/web/src/components/administration/` - the administrator tabs: Activity,
  Users, Data export and System status.
- `apps/web/src/app/api/` - App Router route handlers for opportunities,
  compliance documents, suppliers, contracts, health and the administrator
  routes under `api/admin/`.
- `apps/web/drizzle/` - committed SQL migrations and the drizzle-kit journal.
- `apps/web/scripts/seed.ts` - demo data seed for empty tables.
- `apps/web/src/instrumentation.ts` - Node.js startup migration hook.
- `apps/web/src/lib/__tests__/` and component `__tests__/` folders - Vitest
  suites.
- `apps/web/public/demo-documents/` - bundled Rivers State tender image used by
  the intake demo.
- `docs/` - architecture, roadmap and status documentation.
- `package.json` and `package-lock.json` - root npm workspace configuration.

## Milestone 1 Outcome

Milestone 1 (Prototype Stabilization) is complete for the prototype scope:

- Repository hygiene: `.verification/`, `*.log`, `.next/` and `.env*` are
  ignored. Previously tracked verification artifacts and dev-server logs were
  removed from the Git index without deleting them from disk.
- Data-access boundary: `src/lib/data/repository.ts` defines async contracts for
  opportunities and compliance documents. The localStorage implementations are
  selected in `src/lib/data/active-repository.ts`. Screens use
  `useOpportunities` and `useComplianceDocuments`; they no longer import the
  demo stores or `mock-data.ts`.
- Environment configuration: public runtime values are read and validated with
  Zod in `src/lib/env.ts` and documented in `apps/web/.env.example`. No secrets
  are stored in code.
- State consistency: the dashboard and opportunity detail page read the same
  shared store as the Opportunities page. Manually added opportunities appear in
  all three places.
- Intake routing: manually added opportunities get an intake review generated
  from their opportunity record. The store no longer falls back to the Rivers
  State seed for a different opportunity.
- Document expiry: the dashboard has a "Documents expiring" panel for expired
  documents and the 7, 14 and 30 day windows. The rules live in the pure module
  `src/lib/compliance-expiry.ts`.
- Tests: Vitest + React Testing Library are configured. `npm test` runs 49 tests
  covering hydration/validation and corrupt-storage recovery, generated intake
  reviews, stage transitions, expiry status, compliance matching, assessment
  scoring, approval blockers and submission readiness.
- Documentation: architecture and roadmap now describe the planned Azure
  platform, clearly marked PLANNED, NOT BUILT. The web README describes the
  product, local setup, structure and prototype limits.

No Dockerfile, container definition, GitHub Actions workflow, Terraform or cloud
code was added. The project owner handles containerization, CI/CD and
infrastructure separately.

## Milestone 2 Outcome: Shared PostgreSQL Backend

Milestone 2 (shared backend foundation) is built for the API scope. It is not a
production release because authorization is an email allow-list only and there
are no roles.

- Database layer: Drizzle ORM with node-postgres. `opportunities` and
  `compliance_documents` use normal columns for id, title, stage, deadline, owner,
  status, expiry date and created/updated timestamps. Nested workflow documents
  (intake, compliance review, assessment, tasks, approvals, checklist, submission)
  are JSONB. The trade-off is documented in `docs/ARCHITECTURE.md`.
- Migrations: drizzle-kit generates SQL into `apps/web/drizzle/`. The files are
  committed. `outputFileTracingIncludes` ships them in the standalone build.
- Startup migrations: `apps/web/src/instrumentation.ts` runs on the Node.js runtime
  only when `RUN_MIGRATIONS_ON_START=true`. A Postgres advisory lock serializes
  replicas.
- Configuration: `DATABASE_URL` is server-only. `DATABASE_SSL=true` enables TLS
  (Azure requires it). No connection string is exposed to the browser.
- API routes: GET/POST `/api/opportunities`, GET/PUT/DELETE
  `/api/opportunities/[id]`, the same shape for `/api/compliance-documents` and
  `/api/health`. Every request body is validated with Zod. Status codes are 200/201,
  204, 400, 404, 409 and a generic 500. Error responses and logs omit database detail.
- HTTP repository: `apps/web/src/lib/data/http-repository.ts` implements the existing
  contracts. `active-repository.ts` selects it when `NEXT_PUBLIC_DATA_SOURCE=api`.
  The localStorage demo remains the default.
- Seed: `npm run db:seed --workspace=web` inserts demo data only into empty
  tables. Both tables are written in one transaction.
- Tests: PGlite suites cover migrations, the database repository and every API
  handler, including validation errors, 404s, 409s and health 200/503. A mocked
  fetch suite covers the HTTP repository: snapshot identity, create, update,
  cold-cache update with the PUT-to-POST fallback, workflow writes, tender
  re-upload preservation and delete.

**Authentication is now built** (see the next section). Every API route requires
a signed-in, allow-listed Google account. There are still no roles or
organization isolation, so every approved user can read and write all data.

## Milestone 3 Outcome: Google Authentication

Milestone 3 (authentication) is built. Authorization is the email allow-list
only; there are no roles or organization scoping yet.

- Auth.js (NextAuth `5.0.0-beta.32`) with the Google provider and JWT sessions.
  No user, account or session tables were added.
- Allow-list: the `signIn` callback rejects any account that is not from Google,
  whose `email_verified` claim is not `true`, or whose email is not in
  `ALLOWED_EMAILS`. The list is comma-separated, trimmed and case-insensitive.
  A missing or empty list denies everyone (fail closed). Rejected users land on
  `/access-denied`.
- App protection: `apps/web/src/proxy.ts` (Next.js 16 request interception)
  checks every page and API request. Anonymous page requests redirect to
  `/sign-in` with a `callbackUrl`. Anonymous API requests return
  `401 {"error":"Authentication required."}`. Public paths are `/api/health`,
  `/api/auth/*`, `/sign-in`, `/access-denied` and static assets.
- Defense in depth: every protected API route handler calls
  `requireApiSession`, and the protected route layout calls `auth()` again. The
  allow-list is checked per request, so removing an address takes effect even if
  a JWT still exists.
- UI: the header shows the signed-in name, email and Google avatar, and the user
  menu signs out. The dashboard helper text names the active data source instead
  of always saying "local demo store".
- Configuration: `AUTH_SECRET`, `AUTH_GOOGLE_ID`, `AUTH_GOOGLE_SECRET`,
  `AUTH_TRUST_HOST=true` and `ALLOWED_EMAILS` are server-only runtime values.
  Google OAuth redirect URI: `<APP_URL>/api/auth/callback/google`.
- Tests: allow-list parsing and matching (allowed, denied, empty list, case
  differences), proxy request policy, 401 responses on every protected API
  handler, and the public `/api/health` route.

Authorization is **email allow-list only**. Roles, organization ownership and
tenant isolation are still NOT BUILT.

## Milestone 4 Outcome: Compliance Expiry Alerts

The daily compliance expiry email is built as a separate Azure Functions app.
It is not deployed from this repository: container, CI/CD and Terraform work
stays with the project owner.

- Shared rules: the pure expiry rules moved from
  `apps/web/src/lib/compliance-expiry.ts` to `packages/compliance-rules`. The
  web app imports the package, so its behaviour is unchanged and the dashboard,
  the compliance vault and the alert job share one source of truth.
- New workspace: `apps/alerts` uses the Azure Functions Node.js v4 programming
  model and TypeScript strict mode.
- `dailyExpiryAlert` is a timer trigger. `ALERT_SCHEDULE` holds the six-part
  NCRONTAB expression, default `0 0 12 * * *` (12:00 UTC).
- `runExpiryAlertNow` is an HTTP POST trigger with `authLevel: "function"` for
  manual testing. Its response contains counts and status flags only.
- The job reads `compliance_documents` with `pg`, read-only. `DATABASE_URL` is
  required and `DATABASE_SSL=true` enables TLS. It does not run migrations.
- Documents are grouped into expired, within 7, within 14 and within 30 days.
  Each document is in exactly one group. Documents without an expiry date are
  not in the email.
- One summary email goes out through Azure Communication Services Email. It has
  HTML and plain-text bodies with the document name, type, expiry date, days
  left and a link to `<APP_URL>/compliance`. The subject is like
  `Eldov BidOS: 3 expired, 2 expiring within 30 days`.
- With nothing expiring, no email is sent unless `ALERT_SEND_WHEN_EMPTY=true`.
- Settings are validated with Zod. Missing ACS, sender or recipient settings
  fail closed: the job logs an error and sends nothing. Logs never include
  secrets, connection strings or full email addresses.
- Packaging: `npm run build --workspace=alerts` compiles to `apps/alerts/dist`;
  `npm run package --workspace=alerts` writes the self-contained deploy folder
  `apps/alerts/dist-package/`.
- Tests: Vitest covers grouping boundaries, email content and subject,
  empty-result behaviour, missing settings, send and read failures, the mocked
  ACS client and the read-only query on PGlite.
- Root `lint`, `typecheck` and `test` run across `web`, `alerts` and
  `compliance-rules`. The root `build` builds the shared package first.

## Milestone 5 Outcome: Polish And Server-Side Workflow Enforcement

This milestone hardens the API and finishes the account menu. It adds no cloud
resources and no infrastructure.

- Alert email: when a document name and type are the same, the HTML table shows
  one "Document" column with the text once. When they differ, the type appears
  as a small secondary line under the name. The plain-text body uses the same
  rule: `Name` or `Name (Type)`.
- User menu: "Profile" opens a read-only `/profile` page with the signed-in
  name, email, avatar and a "Sign out" button. "Support" is a `mailto:` link to
  the server-only `SUPPORT_EMAIL` value and is hidden when that value is empty.
  "Workspace Settings" was removed because no settings exist yet.
- Server-side workflow gates: `PUT /api/opportunities/[id]` loads the stored
  record before it writes. It rejects a stage change that the pure
  `opportunity-workflow` rules do not allow. It also rejects a submission that
  is marked ready or recorded when the pure `submission-readiness` approval and
  checklist gates fail. Rejections return 409 with a stable message that
  contains no user, token or database detail. The guard module is
  `apps/web/src/lib/opportunity-update-guard.ts`; it imports the existing rule
  modules and copies no rule logic.
- Tests: alert email content tests cover matching and different name/type
  values. User-menu tests cover the Profile link, the Support mailto link, the
  hidden Support item and the removed Workspace Settings item. API handler tests
  cover allowed and rejected stage changes and blocked and allowed submissions.
- Configuration: `SUPPORT_EMAIL` is documented in `apps/web/.env.example` as an
  optional server-only value.

## Round 1 Outcome: Every Existing Page And Button Works

Round 1 makes every page and control that existed before the round work. It
adds no cloud resources, no database tables and no new environment variables.
Suppliers, Contracts and Administration stay as placeholder pages for later
rounds.

- Header search now works. It searches opportunities by title, reference and
  agency, and compliance documents by name and type. Results appear in a
  grouped command menu with links, arrow-key navigation, Enter to open and Esc
  to close. `GlobalSearch` remounts on navigation, so a panel never stays open
  after a route change.
- The notification bell lists real alerts computed from existing records:
  compliance documents that are expired or expire within 30 days, active
  opportunity deadlines within 7 days (overdue deadlines included), and
  opportunities in the `Awaiting Approval` stage. Document alerts classify by
  expiry date even while a document is under review. Each alert links to the
  compliance vault, the opportunity record or the submission page. The red dot
  shows only when at least one alert exists.
- The dashboard row menu and the opportunities row menu share one component,
  `OpportunityRowActionsMenu`. Open record, Review intake (intake review stage
  only), Compliance review, Bid assessment, Approvals & submission, Edit,
  Duplicate (opportunities list) and Archive are real actions. Edit opens the
  existing add dialog in edit mode and saves through `updateOpportunity`;
  Archive saves through `deleteOpportunity`.
- The dashboard `Add Opportunity` and `Upload Tender` buttons open the existing
  dialogs and save through the repository. The Deadline Attention `Open`
  buttons link to the related opportunity.
- The opportunity record page has an `Edit Opportunity` button. The dialog keeps
  the workflow fields (stage, readiness, upload name) and updates only the
  editable tender fields.
- The `/tasks` page aggregates every task from the existing assessment records.
  It shows task, opportunity link, owner, due date and status, with filters for
  status, owner and overdue only, and a due-date sort. Overdue tasks are
  highlighted. The done checkbox saves through `upsertAssessmentTask`, so it
  works in local and API mode. It shows an empty state and uses cards on small
  screens and a table from the `md` breakpoint.
- The `/reports` page is read-only. It shows opportunities by stage, submitted
  versus not submitted, upcoming deadlines in the next 30 days and compliance
  documents by status (expired, expiring within 30 days, valid, missing). Stat
  cards and text-labelled bar charts keep the current design and stay readable
  at phone width.
- Pure, tested modules hold the rules:
  `src/lib/workspace-search.ts`, `src/lib/workspace-notifications.ts`,
  `src/lib/workspace-tasks.ts` and `src/lib/workspace-reports.ts`.
- New tests cover search ranking and limits, notification rules and order, task
  aggregation, filters, sorting and toggle payloads, report calculations, and
  the shared row menu actions.

## Round 2 Outcome: Suppliers And Contracts

Round 2 replaces the Suppliers and Contracts placeholders with database-backed
features. Administration stays a placeholder. No Dockerfile, container
definition, GitHub Actions workflow, Terraform or cloud code was added.

- Database: migration `0001_fine_patch.sql` adds the `suppliers`, `contracts`,
  `contract_milestones` and `opportunity_suppliers` tables. Existing tables and
  data are unchanged. `opportunity_suppliers` is a composite-key join table with
  foreign keys to both sides, so a deactivated supplier keeps every link.
- Suppliers: `/suppliers` lists suppliers with search and category and status
  filters, an add/edit dialog, and stacked cards below the `md` breakpoint. The
  detail page `/suppliers/[id]` shows every field and the linked opportunities.
  Suppliers are deactivated, never deleted.
- Opportunity suppliers: the opportunity record page has a Suppliers panel that
  links an active supplier and unlinks one.
- Contracts: `/contracts` lists contracts with search, status and "ending within
  60 days" filters, a create dialog, and cards below `md`. The detail page
  `/contracts/[id]` shows the contract, its milestones, and paid versus
  outstanding totals. A `Create contract` button on a `Submitted` opportunity
  opens the contract dialog with the opportunity prefilled.
- Milestones: description, due date, amount, status (pending, invoiced, paid)
  and paid date. Zod requires a paid date when the status is paid.
- Money: contract values and milestone amounts are stored as `bigint` integer
  minor units (kobo). The reason is documented in `docs/ARCHITECTURE.md`.
- API: `GET/POST /api/suppliers`, `GET/PUT/DELETE /api/suppliers/[id]` (DELETE
  deactivates), `GET/POST /api/opportunities/[id]/suppliers`,
  `DELETE /api/opportunities/[id]/suppliers/[supplierId]`, `GET/POST
  /api/contracts`, `GET/PUT /api/contracts/[id]` and
  `POST /api/opportunities/[id]/restore`. Every route checks the session and
  validates the body with Zod.
- Data layer: `SupplierRepository` and `ContractRepository` join the repository
  contract, with localStorage and HTTP implementations. Screens do not change
  between local and API modes.
- Notifications: the header bell adds contract alerts for active contracts that
  end within 30 days, and for unpaid milestones that are overdue or due within 7
  days.
- Archive improvements: archiving asks for confirmation, the opportunities page
  has an Active/Archived view, and archived opportunities can be restored from
  the row menu.
- Seed: `npm run db:seed --workspace=web` inserts three demo suppliers, their
  opportunity links and one demo contract with three milestones. It does this
  only when the supplier and contract tables are empty.
- Responsive layout: supplier and contract lists use tables from `md` and
  stacked cards at phone width. Dialogs use one-column forms on small screens.

## Round 3 Outcome: Administration Area

Round 3 replaces the Administration placeholder with a real administrator
area. After this round no placeholder page, "Shell route" badge or dead button
remains in the app. No Dockerfile, container definition, GitHub Actions
workflow, Terraform or cloud code was added.

- Administrator access: the new server-only `ADMIN_EMAILS` value is a
  comma-separated, case-insensitive list. Only those signed-in users see the
  Administration nav item, can open `/administration` and can call
  `/api/admin/*`. A missing or empty list means nobody is an administrator
  (fail closed) and the rest of the app keeps working. An administrator must
  also be on `ALLOWED_EMAILS`.
- Enforcement layers: `proxy.ts` (redirect to `/access-denied` for pages and a
  403 JSON response for admin APIs), every admin route handler through
  `requireAdminApiSession`/`requireAdminApiActor`, and the server page itself.
- Migration `0002_audit_events.sql` adds the `audit_events` table: `id`,
  `occurred_at`, `actor_email`, `action`, `entity_type`, `entity_id`,
  `entity_label` and `summary`, with indexes on the timestamp, entity type and
  actor. Existing tables are unchanged.
- Audit recording: every existing write API records one event in the same
  request with the signed-in user's email. Actions are create, update, archive,
  restore, delete, deactivate, link, unlink and status-change, plus export for
  administrator downloads. Milestone creates, removals and status changes from
  a contract replace are recorded too. Rows hold short labels and summaries
  only: no request bodies, secrets or document contents.
- Activity tab: newest first, filters for entity type, actor email and a date
  range, with 20 rows per page and Previous/Next controls.
- Users tab: read-only list of `ALLOWED_EMAILS` with an `admin` badge for
  `ADMIN_EMAILS`, and a note that access is managed in infrastructure
  (Terraform), not in the app.
- Data export tab: CSV downloads for opportunities (active and archived),
  compliance documents, suppliers, contracts and contract milestones. Fields
  follow RFC 4180 escaping, spreadsheet formulas are neutralised, dates use
  `yyyy-mm-dd`, and contract money uses major units with its currency (for
  example `150000.00 NGN`). Each download writes one `export` audit event.
- System status tab: the same database health check as `/api/health`, the
  applied migration count from the Drizzle journal, the optional `APP_VERSION`
  value (`unknown` when missing), and the active data source. No host, user,
  connection string or error text is returned.
- Removed: `src/components/layout/section-placeholder.tsx` and its last use.
- Admin APIs: `GET /api/admin/audit-events`, `GET /api/admin/system-status` and
  `GET /api/admin/exports/[dataset]`. All are administrator-only.
- The administrator area is responsive: the tab bar scrolls horizontally, the
  activity log uses cards below `md` and a table from `md`, and the user list
  uses stacked rows below `md`.

## Completed Prototype Modules

- Professional application shell and dashboard:
  - `apps/web/src/components/layout/` provides the persistent enterprise shell,
    sidebar, header search, notifications button, user menu and responsive
    layout.
  - `apps/web/src/components/dashboard/dashboard-client.tsx` renders live
    metrics, deadline attention, the active opportunity table and the document
    expiry panel from the hydrated demo stores.
- Opportunities management:
  - `apps/web/src/components/opportunities/opportunities-client.tsx` provides
    summary metrics, filtering, deadline sorting, add opportunity, duplicate,
    archive, upload tender, loading skeletons and local action messages.
  - Writes go through `createOpportunity`, `deleteOpportunity` and
    `stageTenderUpload` on the repository.
- Local tender upload and intake review:
  - `upload-tender-dialog.tsx` accepts PDF, PNG, JPG and JPEG selections up to
    25 MB and stages a demo tender.
  - `intake-review/intake-review-client.tsx` provides a multi-section React Hook
    Form and Zod-validated intake workflow with save-progress and
    mark-complete actions.
  - The intake-review route now works for any stored opportunity, including
    manually added ones.
- Opportunity detail:
  - `opportunity-detail-client.tsx` shows the selected opportunity from the
    shared store, including manually added records.
- Compliance document vault:
  - `compliance-client.tsx` supports listing, filtering, adding, editing,
    replacing, deleting, detail drawer viewing, loading skeletons, storage
    error messages and success toasts.
  - All document reads and writes use `useComplianceDocuments`.
- Tender compliance matching:
  - `src/lib/compliance-review-matching.ts` maps tender requirements to
    compliance documents through deterministic text/category rules.
  - `compliance-review-client.tsx` supports suggested matches, manual evidence
    selection, link/unlink, not-applicable reasons, notes, scoring, blockers and
    mark-complete behavior.
- Bid assessment and task management:
  - `assessment-client.tsx` supports weighted assessment scoring,
    recommendation labels, management decision recording, opportunity stage
    changes, task creation/editing/deletion, filters, owner changes and status
    changes.
  - Scoring and recommendation rules live in `src/lib/assessment-scoring.ts`.
- Approvals, submission checklist and submission recording:
  - `submission-client.tsx` supports technical, compliance, commercial and
    managing director approvals; final approval prerequisites; rejection-note
    validation; checklist owner/status/notes; readiness blockers; mark-ready; and
    final submission metadata recording.
  - Approval gates, checklist gates and readiness calculations live in
    `src/lib/submission-readiness.ts`.

## Partially Completed Modules

- The dashboard and detail pages share the hydrated demo store, but all data is
  still browser-local. A different browser or device shows different records.
- The dashboard "Deadline Attention" list and the header notification menu are
  derived from current records. They are in-app alerts, not a deployed
  notification service.
- Compliance review, assessment and submission pages are client-only workflows
  without server authorization or durable persistence.
- The Administration area reads the shared PostgreSQL database. In local demo
  mode without a reachable database, the Activity, Data export and System
  status tabs show a clear message and no data.
- The `NEXT_PUBLIC_DATA_SOURCE=api` option is implemented. It needs a reachable
  PostgreSQL database and the API routes. If the API is unavailable, screens show
  empty states or a generic compliance load error instead of falling back to local
  data.

## Temporary Demo Implementations

- `apps/web/src/lib/mock-data.ts` remains the seed source for demo
  opportunities, attention data and the Rivers State intake review. The seed is
  used only by the demo stores and repository implementation.
- `demo-opportunity-store.ts` and `demo-compliance-store.ts` are browser-local
  demo stores. They now sit behind the repository contract.
- `stageDemoTenderUpload` always stages the fixed Rivers State tender demo record
  and does not parse the selected file.
- Intake values are manually reviewed demo values from the bundled tender image,
  not OCR or AI output.
- Assessment defaults, submission checklist defaults and compliance document
  defaults are seeded in code.
- The dashboard shows seeded demo data on first render, then hydrates from
  `localStorage`.

## localStorage Usage

- Opportunity workflow key: `eldov-bidos-demo-opportunity-store-v1`.
- Compliance vault key: `eldov-bidos-demo-compliance-store-v1`.
- The UI reads and writes through `src/lib/data`, not the stores directly.
- Stored data includes tender metadata, intake fields, compliance requirement
  overrides, assessment records, tasks, approvals, checklist items, submission
  receipts, compliance document metadata, filenames and expiry state.
- Stores validate and normalize JSON on hydration and repair missing default
  records. Data remains client-visible and editable through browser developer
  tools.

## Mock Or Metadata-Only File Handling

- Tender upload validates file type and size in the browser, then stores only
  the selected filename and source.
- Compliance document add/replace stores only metadata, the selected filename
  and the inferred file type.
- Submission recording stores receipt and photograph filenames only.
- No file bytes are uploaded, scanned, encrypted, virus-scanned, versioned or
  stored privately.
- The only bundled document asset is
  `apps/web/public/demo-documents/rivers-state-ministry-of-works-tender.jpg`.

## Automated Tests

- Runner: Vitest. The web app uses jsdom and React Testing Library; the shared
  package and the alerts app use the Node environment.
- Root command: `npm test` runs every workspace: 317 tests across 36 files.
- Web commands: `npm run test --workspace=web`,
  `npm run test:watch --workspace=web`.
- Alerts commands: `npm run test --workspace=alerts`,
  `npm run test:watch --workspace=alerts`.
- Current result: 264 web tests, 40 alerts tests and 13 shared rules tests.
- Covered: localStorage parsing/hydration/validation, repository hydration,
  writes and corrupt-storage recovery, generated intake reviews for manual
  opportunities, opportunity stage transitions, document expiry status and buckets,
  compliance matching/scoring/blockers, weighted assessment scoring and
  recommendation thresholds, approval blockers, checklist gates and submission
  readiness.
- Backend coverage (PGlite): SQL migrations and idempotency, table and column
  types, opportunity JSONB round trips, archive/restore, duplicate ids, compliance
  create/update/clear and status snapshots, API 201/200/204/400/404/409 paths,
  malformed JSON, workflow id mismatches and health 200/503.
- API-mode client coverage (mocked fetch): stable server snapshots, list/load,
  create, update with nested workflow preservation, cold-cache read before PUT,
  404 PUT-to-POST fallback, decision writes, tender re-upload preservation,
  delete and compliance load/create/update/delete/error states.
- Authentication coverage: allow-list parsing and matching (allowed, denied,
  empty list, case differences), the full Google sign-in rule, proxy request
  policy, 401 on every protected API handler without a valid session, and the
  public health endpoint.
- Header coverage: the user menu shows the signed-in name, email and Google
  avatar source, falls back to the email and initials, links Profile to
  `/profile`, links Support to the configured mail address, hides Support when
  no address is set, omits Workspace Settings, and calls sign-out.
- Round 3 coverage: administrator allow-list parsing and matching (admin,
  non-admin, empty list, case differences and fail closed); admin API 401, 403
  and empty-list 403 responses; 404 for an unknown export dataset; 400 for an
  invalid activity query; proxy policy for `/administration` and `/api/admin/*`
  (page redirect, API 403, anonymous sign-in); one audit event recorded from
  every write route, with actor normalization and action coverage (create,
  update, status-change, archive, restore, delete, deactivate, link, unlink,
  milestone changes and export); activity filters for entity type, actor and
  date range, and pagination; CSV escaping (comma, quote, newline, tab and
  formula prefix), `yyyy-mm-dd` dates, major-unit money and the five dataset
  exports; the `audit_events` table, its columns and indexes; system status
  health, migration count, version fallback and data source; and the
  administration tab UI with the Users list, admin badges and Terraform note.
- Round 2 coverage: integer minor-unit money parsing and formatting, contract
  totals, the 60 day ending filter and contract filters; supplier search and
  filters, active counts and rating averages; supplier create/read/update/
  deactivate and opportunity links on PGlite; contract create with milestones,
  milestone reconciliation on replace and duplicate ids; archived opportunity
  list and restore; supplier and contract API 200/201/204/400/404/409 paths;
  401 responses for every new route; contract and milestone notification rules;
  archive confirmation and restore row actions.
- Round 1 coverage: workspace search matching, ranking and result limits;
  notification rules for expired and expiring documents, deadlines within 7
  days, overdue deadlines, approval queues and alert order; task aggregation
  across opportunities, overdue flags, filters, due-date sorting, summary
  counts and done/not-done toggle payloads; report counts for stages, submission
  split, 30-day deadlines and four compliance buckets; shared row menu open,
  edit and archive actions.
- Not covered yet: full page rendering with the router, browser end-to-end
  flows, accessibility scans and Playwright tests.

## Known Technical Debt

- **Authorization is an email allow-list plus a separate administrator
  allow-list.** Authentication works, but there are no roles, tenant isolation or
  organization scoping. Every approved user can read and write all business data;
  administrators can also read the audit trail, the user list and exports.
- API writes replace a whole opportunity record. PUT now enforces stage
  transitions and the submission approval and checklist gates with the shared
  pure rules. Intake review, compliance matching and assessment scoring still
  rely on the client. Audit events are now written, but they are best effort:
  a failed audit insert does not fail the business write.
- JSONB workflow documents cannot enforce their internal shape in the database; Zod
  validates them at the API boundary.
- There is no optimistic concurrency control. Two users who edit one opportunity
  at the same time can overwrite each other (last write wins).
- Contract values and milestone amounts are integer minor units. Opportunity
  estimated values still use the older `double precision` column and formatted
  `value` label, so opportunity money has not moved to integer minor units yet.
- Audit events are append-only in the application, but the database has no
  trigger or role that prevents a manual edit. There is no retention policy and
  no export of the audit trail itself.
- Compliance matching is deterministic keyword/category matching, not
  document-aware extraction.
- File upload controls do not provide private storage, virus scanning, OCR or
  immutable evidence records.
- Dashboard metrics, the header notifications and the reports page are computed
  from the current prototype data on the client. They are useful workspace
  summaries, not audited production reporting.
- The expiry alert job sends one email to one static recipient list. It has no
  per-organization scoping, no deduplication of repeat sends and no retry or
  dead-letter handling for a failed send. It sends at most one email a day.
- Browser verification artifacts still exist on disk under `.verification/` but
  are no longer tracked by Git.

## Missing Production Capabilities

All items below are planned, not built. The target platform is Microsoft Azure.

- Role-based authorization and organization scoping (Google authentication is
  built, but every approved user has full access).
- Azure Container Apps API and Azure Container Registry.
- Organization-scoped data ownership and role-based authorization. The
  current administrator check is a second email allow-list, not a role model.
- Private Azure Blob Storage for tender and compliance documents.
- Azure AI Document Intelligence OCR and Azure OpenAI structured extraction.
- Deployment of the built `apps/alerts` function app to an Azure Functions
  Flex Consumption plan. The app code and deploy package exist; the Azure
  resource, deployment pipeline and an alert on failed runs are not built in
  this repository.
- Application Insights and Log Analytics monitoring and alarms.
- GitHub Actions CI/CD with OIDC, managed separately by the project owner.
- Terraform infrastructure as code, managed separately by the project owner.

## Current MVP Completion Status

The prototype demonstrates the core bid-operations workflow end to end for
demo data:

- Add or upload a tender.
- Open an intake review for any stored opportunity and confirm tender data.
- Match eligibility requirements against the local compliance vault.
- Score the opportunity, record a management decision and manage preparation
  tasks.
- Capture approvals, checklist readiness and submission metadata.
- See added opportunities and expiring documents on the dashboard.

API mode now shares business data through PostgreSQL, but the product is not
production-ready: the API requires an approved Google account but has no roles,
documents are filename metadata only, and there is no audit history or monitored
deployment. The compliance expiry email job is built and packaged as
`apps/alerts`, but it is not deployed yet.

## Next Recommended Milestone

Authentication is built. The next milestone should add authorization and harden
the shared backend:

- Add role-based authorization (bid manager, compliance officer, technical and
  commercial reviewer, executive approver, administrator and read-only viewer)
  on top of the email allow-list.
- Add organization ownership to every table and scope every query by organization.
- Extend server-side validation to intake review, compliance matching and
  assessment scoring.
- Add audit events for material writes.
- Add optimistic concurrency control to prevent lost updates.
- Move opportunity estimated values to integer minor units, as contracts already
  do.
- Keep the localStorage implementation as an explicit demo mode.
