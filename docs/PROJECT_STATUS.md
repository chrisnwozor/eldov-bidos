# Eldov BidOS Project Status

Last inspected: 2026-07-30

## Product Purpose

Eldov BidOS is a bid-operations workspace for Nigerian government procurement. The current app helps a bid team track tender opportunities, intake a local tender document, manage statutory compliance evidence, match tender eligibility requirements against the compliance vault, assess bid viability, coordinate preparation tasks, collect approvals, and record submission metadata.

The current application is an interactive prototype until authentication, backend APIs, shared database storage, and private cloud file storage are implemented.

## Current Branch And Repository Structure

Current branch: `chore/agentic-engineering-team`

- `.agents/skills/eldov-ui-design/` - repository UI design guidance for Eldov BidOS.
- `.verification/` - existing screenshot, browser profile, and verification artifacts.
- `apps/web/` - the only active npm workspace app.
- `apps/web/src/app/` - Next.js App Router pages.
- `apps/web/src/components/` - layout, dashboard, opportunities, compliance, and shadcn/ui components.
- `apps/web/src/lib/` - mock data, local demo stores, navigation, utilities, and compliance matching rules.
- `apps/web/public/demo-documents/` - bundled Rivers State tender image used by the intake demo.
- `packages/` - present but currently empty.
- `package.json` and `package-lock.json` - root npm workspace configuration.

## Completed Prototype Modules

- Professional application shell and dashboard:
  - `apps/web/src/components/layout/app-shell.tsx`, `app-sidebar.tsx`, and `app-header.tsx` provide the persistent enterprise shell, sidebar, header search, notifications button, user menu, and responsive layout.
  - `apps/web/src/app/page.tsx` renders dashboard metrics, deadline attention, compliance attention, and a priority tender table from mock data.
- Opportunities management:
  - `apps/web/src/components/opportunities/opportunities-client.tsx` provides summary metrics, filtering, deadline sorting, add opportunity, duplicate, archive, upload tender, loading skeletons, and success/local action messages.
  - `apps/web/src/lib/demo-opportunity-store.ts` persists opportunity changes in browser `localStorage`.
- Local tender upload and intake review:
  - `apps/web/src/components/opportunities/upload-tender-dialog.tsx` accepts PDF, PNG, JPG, and JPEG selections up to 25 MB and stages a demo tender.
  - `apps/web/src/components/opportunities/intake-review/intake-review-client.tsx` provides a multi-section React Hook Form and Zod-validated intake review workflow with save-progress and mark-complete actions.
- Shared localStorage opportunity persistence:
  - `apps/web/src/lib/demo-opportunity-store.ts` centralizes opportunity, intake review, compliance review, assessment, task, approval, checklist, and submission state under `eldov-bidos-demo-opportunity-store-v1`.
  - It uses `useSyncExternalStore`, hydration state, storage-event syncing, validation of stored JSON shape, normalization, and default-record creation.
- Compliance document vault:
  - `apps/web/src/components/compliance/compliance-client.tsx` supports listing, filtering, adding, editing, replacing, deleting, detail drawer viewing, loading skeletons, storage error messages, and success toasts.
  - `apps/web/src/lib/demo-compliance-store.ts` tracks document metadata and status calculations under `eldov-bidos-demo-compliance-store-v1`.
- Tender compliance matching:
  - `apps/web/src/lib/compliance-review-matching.ts` maps tender requirements to compliance documents through deterministic text/category rules.
  - `apps/web/src/components/opportunities/compliance-review/compliance-review-client.tsx` supports suggested matches, manual evidence selection, link/unlink, not-applicable reasons, notes, scoring, blockers, and mark-complete behavior.
- Bid assessment and task management:
  - `apps/web/src/components/opportunities/assessment/assessment-client.tsx` supports weighted assessment scoring, recommendation labels, management decision recording, opportunity stage changes, task creation/editing/deletion, task filters, owner changes, status changes, and local persistence.
- Approvals, submission checklist, and submission recording:
  - `apps/web/src/components/opportunities/submission/submission-client.tsx` supports technical, compliance, commercial, and managing director approvals; final approval prerequisites; rejection-note validation; checklist owner/status/notes; readiness blockers; mark-ready; and final submission metadata recording.

## Partially Completed Modules

- Dashboard data is polished but static. It reads from `apps/web/src/lib/mock-data.ts` rather than the hydrated local opportunity store, so it does not reflect local opportunity changes.
- The opportunity detail route at `apps/web/src/app/opportunities/[id]/page.tsx` is a placeholder record view backed by `activeOpportunities` mock data only. It does not load newly added local opportunities.
- Intake review routing depends on `getTenderIntakeReviewByOpportunityId` from `mock-data.ts`, so only the bundled Rivers State intake review has a server route. Arbitrary manually added opportunities do not yet get a generated intake review route.
- Compliance review, assessment, and submission pages can read the shared demo opportunity store after hydration, but they are still client-only workflows without server authorization or durable persistence.
- The navigation routes for Tasks, Suppliers, Contracts, Reports, and Administration exist, but each renders `SectionPlaceholder` only.
- The root dashboard Add Opportunity and Upload Tender buttons are visual actions only; the interactive versions are on the Opportunities page.

## Temporary Demo Implementations

- `apps/web/src/lib/mock-data.ts` is the central static seed data source for dashboard records, active opportunities, attention panels, and the Rivers State intake review.
- `apps/web/src/lib/demo-opportunity-store.ts` and `apps/web/src/lib/demo-compliance-store.ts` are browser-local demo stores rather than production persistence.
- `stageDemoTenderUpload` always stages the fixed Rivers State tender demo record and does not parse the selected file.
- Intake values are manually reviewed demo values from the bundled tender image, not OCR or AI output.
- Assessment defaults, submission checklist defaults, and compliance document defaults are seeded in code.
- Existing browser verification artifacts live under `.verification/`.

## localStorage Usage

- Opportunity workflow key: `eldov-bidos-demo-opportunity-store-v1`.
- Compliance vault key: `eldov-bidos-demo-compliance-store-v1`.
- Stored data includes tender opportunity metadata, intake review fields, compliance requirement overrides, assessment records, bid tasks, approvals, checklist items, submission receipts, compliance document metadata, filenames, and expiry/review state.
- The stores validate and normalize JSON on hydration, but the data is still client-visible and user-editable through browser developer tools.

## Mock Or Metadata-Only File Handling

- Tender upload validates selected file type and size in the browser, then stores only the selected filename and source.
- Compliance document add/replace stores only metadata, selected filename, and inferred file type.
- Submission recording stores receipt and photograph filenames only.
- No actual file bytes are uploaded, scanned, encrypted, virus-scanned, versioned, or stored privately.
- The only bundled document asset is `apps/web/public/demo-documents/rivers-state-ministry-of-works-tender.jpg`.

## Known Technical Debt

- No production backend, route handlers, API contracts, repositories, migrations, database, or server-side domain layer.
- No authentication, authorization, roles, tenant isolation, or organization scoping.
- No automated tests are configured in package scripts.
- Money values are stored as numbers/strings in demo records, not integer minor units.
- Opportunity workflow transitions are implemented in the demo store but not yet modeled as audited server-side domain transitions.
- Dashboard and detail pages do not share the same hydrated state as the Opportunities workflow.
- Compliance matching is deterministic keyword/category matching, not document-aware extraction.
- File upload controls do not provide private storage, virus scanning, OCR, or immutable evidence records.
- The app README is still the default Next.js starter README and does not describe Eldov BidOS.
- `.verification/` contains many browser profile artifacts that should be reviewed before production repository hygiene work.

## Missing Production Capabilities

- Cognito authentication and role-based authorization.
- API Gateway/Lambda backend APIs.
- PostgreSQL data model, migrations, and transactional repositories.
- Private S3 object storage for tender and compliance documents.
- Textract OCR and Bedrock structured tender extraction.
- Audit events for material production actions.
- Notifications for deadlines, approvals, document expiry, and processing failures.
- CloudWatch monitoring, alarms, and operational dashboards.
- GitHub Actions CI/CD with OIDC.
- Infrastructure as code with AWS CDK.
- Automated unit, component, integration, accessibility, and Playwright tests.

## Current MVP Completion Status

The prototype is strong enough to demonstrate the core bid-operations workflow end to end for seeded/demo data:

- Upload a local tender selection.
- Review the prefilled Rivers State intake data.
- Complete intake and move to assessment.
- Match eligibility requirements against the local compliance vault.
- Score the opportunity and manage preparation tasks.
- Capture approvals, checklist readiness, and submission metadata.

It is not production-ready because all meaningful business data remains client-side or static, documents are filename metadata only, and there is no server-side identity, authorization, storage, database, audit, or automated regression suite.

## Next Recommended Milestone

Milestone 1 should stabilize the prototype before backend expansion:

- Align dashboard/detail routes with the shared demo store or explicitly mark them as static shell surfaces.
- Add tests around localStorage hydration, opportunity transitions, compliance status/matching, assessment scoring, approval blockers, and submission readiness.
- Document the current demo data model and acceptance criteria for the PostgreSQL/API migration.
