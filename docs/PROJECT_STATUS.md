# Eldov BidOS Project Status

Last inspected: 2026-12-09

## Product Purpose

Eldov BidOS is a bid-operations workspace for Nigerian government procurement.
The current app helps a bid team track tender opportunities, intake a tender
document, manage statutory compliance evidence, match tender eligibility
requirements against the compliance vault, assess bid viability, coordinate
preparation tasks, collect approvals, and record submission metadata.

The application is still an interactive prototype. Authentication, backend APIs,
shared database storage and private cloud file storage are not implemented.

## Current Branch And Repository Structure

Current branch: `milestone-1-stabilization`

- `apps/web/` - the only active npm workspace app.
- `apps/web/src/app/` - Next.js App Router pages.
- `apps/web/src/components/` - layout, dashboard, opportunities, compliance and
  shadcn/ui-style components.
- `apps/web/src/lib/` - demo stores, seed data, pure domain rules, navigation and
  utilities.
- `apps/web/src/lib/data/` - data-access contract, repository implementations,
  selectors and React hooks. This is the UI's only data boundary.
- `apps/web/src/lib/__tests__/` and component `__tests__/` folders - Vitest
  suites.
- `apps/web/public/demo-documents/` - bundled Rivers State tender image used by
  the intake demo.
- `packages/` - present but currently empty.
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
- The dashboard "Deadline Attention" list is derived from local opportunity
  deadlines. It is not a production notification system.
- Compliance review, assessment and submission pages are client-only workflows
  without server authorization or durable persistence.
- Tasks, Suppliers, Contracts, Reports and Administration routes render
  `SectionPlaceholder` only.
- The `NEXT_PUBLIC_DATA_SOURCE=api` option exists, but the HTTP repositories are
  not implemented. Selecting `api` fails loudly instead of silently using local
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

- Runner: Vitest with jsdom and React Testing Library.
- Root command: `npm test`.
- Web commands: `npm run test --workspace=web`,
  `npm run test:watch --workspace=web`.
- Current result: 49 passing tests across 9 files.
- Covered: localStorage parsing/hydration/validation, repository hydration,
  writes and corrupt-storage recovery, generated intake reviews for manual
  opportunities, opportunity stage transitions, document expiry status and buckets,
  compliance matching/scoring/blockers, weighted assessment scoring and
  recommendation thresholds, approval blockers, checklist gates and submission
  readiness.
- Not covered yet: full page rendering with the router, browser end-to-end
  flows, accessibility scans and Playwright tests.

## Known Technical Debt

- No production backend, route handlers, API contracts, migrations, database or
  server-side domain layer.
- No authentication, authorization, roles, tenant isolation or organization
  scoping.
- The HTTP repository implementation and API mode are not built.
- Money values are stored as numbers/strings in demo records, not integer minor
  units.
- Opportunity workflow transitions are pure functions in the client bundle, but
  they are not yet audited server-side transitions.
- Compliance matching is deterministic keyword/category matching, not
  document-aware extraction.
- File upload controls do not provide private storage, virus scanning, OCR or
  immutable evidence records.
- Dashboard metrics and attention lists are demo-only summaries, not production
  reporting.
- Browser verification artifacts still exist on disk under `.verification/` but
  are no longer tracked by Git.

## Missing Production Capabilities

All items below are planned, not built. The target platform is Microsoft Azure.

- Microsoft Entra External ID authentication and role-based authorization.
- Azure Container Apps API and Azure Container Registry.
- Azure Database for PostgreSQL Flexible Server data model and migrations.
- Private Azure Blob Storage for tender and compliance documents.
- Azure AI Document Intelligence OCR and Azure OpenAI structured extraction.
- Audit events for material production actions.
- Azure Functions timer-triggered document-expiry alerts with Azure
  Communication Services email.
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

It is not production-ready because all business data is client-side, documents
are filename metadata only, and there is no server-side identity,
authorization, storage, database, audit or monitored deployment.

## Next Recommended Milestone

Milestone 2 should add the shared backend:

- Implement the HTTP versions of `OpportunityRepository` and
  `ComplianceDocumentRepository` against a typed API.
- Design the PostgreSQL schema for organizations, opportunities, intake reviews,
  requirements, compliance documents and reviews, assessments, tasks, approvals,
  checklists, submissions and audit events.
- Move money values to integer minor units.
- Validate stage transitions and approval gates server-side.
- Keep the localStorage implementation as an explicit demo mode.
