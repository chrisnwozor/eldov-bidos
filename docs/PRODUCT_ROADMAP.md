# Eldov BidOS Product Roadmap

This roadmap protects the current prototype while moving toward a production-grade Nigerian government bid-management platform.

> **Planning note:** every production architecture item in this roadmap is
> **PLANNED, NOT BUILT**. No containers, Azure resources, Terraform code or
> GitHub Actions workflows exist in this repository. The target platform is
> Microsoft Azure, not AWS.

## Milestone 1: Prototype Stabilization And Automated Tests

Business outcome:
Stabilize the existing interactive prototype so core workflows can be changed safely.

Scope:
- Preserve the application shell, dashboard, opportunities, tender upload, intake review, compliance vault, compliance matching, assessment, tasks, approvals, checklist, and submission recording workflows.
- Add automated coverage for localStorage hydration, workflow transitions, validation, and browser refresh behavior.
- Resolve obvious inconsistencies between static mock views and hydrated demo-store views.

Dependencies:
- Existing Next.js app, demo stores, Zod schemas, and shadcn/ui components.

Acceptance criteria:
- `npm run lint`, `npm run build` and `npm test` pass.
- Tests cover happy paths and blocker paths for intake, compliance review, assessment, approval, checklist, and submission readiness.
- Dashboard and detail pages read the same hydrated demo store as the Opportunities page.
- Dashboard/detail state limitations are either fixed or clearly documented in UI/documentation.

Excluded scope:
- Production authentication, APIs, database, private Azure Blob storage, OCR, AI extraction, and cloud deployment.

Key risks:
- Tests may expose hidden coupling between static mock data and hydrated localStorage state.

## Milestone 2: PostgreSQL Data Model And Backend API

Business outcome:
Move bid data from browser-only persistence to shared durable storage.

Scope:
- Design a PostgreSQL schema for organizations, users, opportunities, intake reviews, requirements, compliance documents, compliance reviews, assessments, tasks, approvals, checklists, submissions, and audit events.
- Build modular TypeScript API domain modules and repositories on Azure Container Apps.
- Replace localStorage stores behind API-compatible boundaries.

Dependencies:
- Stabilized prototype workflows and accepted domain model.
- Azure subscription and environment plan.

Acceptance criteria:
- Core opportunity, intake, compliance, assessment, task, approval, checklist, and submission data can be created, updated, and read through typed APIs.
- Domain transitions are explicit and validated server-side.
- Money is stored as integer minor units.
- Migration and seed commands are documented.

Excluded scope:
- Full Entra External ID role enforcement, Blob document bytes, OCR/AI extraction, and notifications.

Key risks:
- Data model churn if production roles and approval rules are not settled first.

## Milestone 3: Microsoft Entra External ID Authentication And Role-Based Permissions

Business outcome:
Protect procurement data and enforce role-aware workflows.

Scope:
- Add Microsoft Entra External ID authentication.
- Define role mappings for bid manager, compliance officer, technical reviewer, commercial reviewer, executive approver, administrator, and read-only viewer.
- Enforce server-side authorization for every API.

Dependencies:
- Backend API boundary and organization model.

Acceptance criteria:
- Unauthenticated users cannot access application data.
- Users can access only authorized organization records.
- Approval and submission actions respect assigned roles.
- Client-only access checks are backed by server-side authorization.

Excluded scope:
- Multi-tenant self-service onboarding and external supplier accounts.

Key risks:
- Retrofitting authorization late can reveal missing organization ownership fields.

## Milestone 4: Private Azure Blob Storage

Business outcome:
Store tender and compliance evidence securely instead of metadata-only filenames.

Scope:
- Add private Azure Blob containers, object keys, time-limited SAS upload/download flows, metadata tables, file versioning, and document access checks.
- Preserve tender, compliance, receipt, and photograph evidence separately.

Dependencies:
- Microsoft Entra External ID identity, API authorization, and backend persistence.

Acceptance criteria:
- Document files are never public.
- Uploads and downloads are scoped to organization and record permissions.
- Metadata records reference private object keys, checksums, sizes, and content types.
- Replacing a compliance file preserves history or explicit version metadata.

Excluded scope:
- OCR, AI extraction, and supplier-facing document exchange.

Key risks:
- Poor object-key design can create future tenant isolation and retention problems.

## Milestone 5: Azure AI Document Intelligence And Azure OpenAI Structured Tender Extraction

Business outcome:
Reduce manual tender intake effort while preserving human review.

Scope:
- Process uploaded tender documents asynchronously.
- Use Azure AI Document Intelligence for OCR and Azure OpenAI for structured tender extraction.
- Populate draft intake fields, lots, dates, fees, packaging instructions, and eligibility requirements.
- Add human-review confirmation before extracted values become trusted workflow data.

Dependencies:
- Private Azure Blob storage, Azure Functions processing flow, backend state model, and audit logging foundation.

Acceptance criteria:
- Uploaded documents produce an extraction job with status, source file, and confidence metadata.
- Intake forms show extracted draft values separately from confirmed values.
- Prompt-injection and unsafe output handling controls are documented and tested.
- Human review is required before downstream compliance matching uses extracted requirements.

Excluded scope:
- Fully autonomous bid/no-bid decisions or automatic supplier pricing.

Key risks:
- Tender documents can contain malformed text, adversarial instructions, scanned images, and ambiguous requirements.

## Milestone 6: Notifications, Audit History And Operational Monitoring

Business outcome:
Make deadlines, approvals, document expiry, and production operations observable.

Scope:
- Add audit history for material business events.
- Add notification rules for expiring documents, overdue tasks, approval blockers, submission deadlines, and failed processing jobs. The scheduled expiry check uses an Azure Functions timer trigger.
- Add Application Insights / Log Analytics logs, metrics, dashboards, and alarms.
- Add Azure Communication Services email integration, triggered by Azure Functions.

Dependencies:
- Backend APIs, authenticated users, and production event model.

Acceptance criteria:
- Users can see audit history for each opportunity and document.
- Notification events are deduplicated and respect organization/user preferences.
- Operational alarms cover API errors, queue failures, processing failures, and storage access failures.

Excluded scope:
- Advanced analytics, external supplier collaboration, and contract payment workflows.

Key risks:
- Notification fatigue if events are not prioritized by business urgency.

## Milestone 7: Eldov Staging Pilot With Real Tenders

Business outcome:
Validate production workflow with Eldov staff and real procurement documents before launch.

Scope:
- Deploy staging infrastructure with Terraform.
- Import or manually create real tender records.
- Run staff through intake, compliance matching, assessment, approvals, and submission recording.
- Capture usability, policy, and data-quality findings.

Dependencies:
- Secure staging environment, authentication, backend persistence, private file storage, tests, and monitoring.

Acceptance criteria:
- Pilot users can complete at least one real tender workflow in staging.
- Findings are triaged into release blockers, MVP follow-ups, and post-MVP backlog.
- Sensitive documents remain private and access-controlled.

Excluded scope:
- Public SaaS onboarding and broad external integrations.

Key risks:
- Real tender complexity may expose missing workflow states, document categories, and exception handling.

## Milestone 8: Supplier Quotations And Pricing

Business outcome:
Support bid costing and supplier coordination after the core bid workflow is stable.

Scope:
- Add supplier records, quote requests, quote comparison, pricing evidence, and commercial review inputs.
- Link supplier quotes to assessment tasks and bid pricing readiness.

Dependencies:
- Core backend data model, document storage, permissions, and audit history.

Acceptance criteria:
- Users can record supplier quotes and compare pricing inputs for an opportunity.
- Commercial reviewers can see quote coverage, missing inputs, and approval readiness.
- Quote documents are private and linked to opportunity records.

Excluded scope:
- Supplier self-service portal and automated supplier negotiation.

Key risks:
- Pricing data is sensitive and requires careful permissions and audit treatment.

## Milestone 9: Contract Execution, Invoices And Payment Tracking

Business outcome:
Extend BidOS from pre-award bid operations into post-award execution tracking.

Scope:
- Add award records, contract obligations, deliverables, invoices, payment milestones, retention, and document evidence.
- Connect submitted opportunities to awarded contracts.

Dependencies:
- Stable opportunity lifecycle, supplier/pricing model, document storage, and organization permissions.

Acceptance criteria:
- Awarded opportunities can become contract records.
- Contract deliverables, invoice statuses, and payment milestones are trackable.
- Audit history captures material contract and payment updates.

Excluded scope:
- Full ERP replacement, accounting ledger, and bank payment execution.

Key risks:
- Contract/payment workflows may require controls outside the original bid-management MVP.

## Milestone 10: Multi-Organization SaaS Expansion

Business outcome:
Turn Eldov BidOS into a tenant-ready SaaS platform for multiple organizations.

Scope:
- Harden organization isolation, onboarding, subscription/billing readiness, admin controls, tenant-scoped reporting, backup/retention policies, and support operations.
- Prepare data export and organization lifecycle controls.

Dependencies:
- Mature production backend, authentication, tenant-scoped authorization, monitoring, audit history, and staging pilot evidence.

Acceptance criteria:
- Every data access path is organization-scoped and tested.
- Tenant onboarding/offboarding is documented and operationally safe.
- Production monitoring and support runbooks exist.
- Cost model is understood per tenant.

Excluded scope:
- Marketplace listing, broad custom integrations, and unrelated procurement modules not approved by roadmap.

Key risks:
- Scaling before tenant isolation and operational support are proven can create security and reliability exposure.
