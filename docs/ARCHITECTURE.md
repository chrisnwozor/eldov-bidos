# Eldov BidOS Architecture

## Current Architecture

Eldov BidOS is currently a single Next.js frontend app in an npm workspace. It
is an interactive prototype, not a production system.

- Frontend: Next.js App Router under `apps/web/src/app`.
- Workspace: root `package.json` uses npm workspaces for `apps/*` and
  `packages/*`; only `apps/web` is active.
- UI system: Tailwind CSS, shadcn/ui-style components, lucide-react icons and
  repository-specific Eldov visual conventions.
- Data access: `apps/web/src/lib/data/repository.ts` defines async
  `OpportunityRepository` and `ComplianceDocumentRepository` contracts plus
  snapshot subscriptions for React.
- Active backend: `apps/web/src/lib/data/active-repository.ts` selects the
  localStorage implementation. It is the single file to change when an HTTP
  implementation exists.
- Demo persistence: `apps/web/src/lib/demo-opportunity-store.ts` and
  `apps/web/src/lib/demo-compliance-store.ts` write to browser `localStorage`.
- Seed data: `apps/web/src/lib/mock-data.ts` holds the demo tender records and
  the bundled Rivers State intake review.
- Pure domain rules: assessment scoring, compliance expiry, compliance
  matching, stage transitions and submission readiness are plain TypeScript
  modules with no React or browser imports.
- Configuration: public runtime values come from validated environment
  variables in `apps/web/src/lib/env.ts`; see `apps/web/.env.example`.
- File workflows: metadata-only local file selections and one bundled public
  demo tender image.
- Tests: Vitest + React Testing Library under `apps/web/src`.
- Backend: no production API, database, authentication, private storage, cloud
  infrastructure, container definitions or CI/CD pipelines exist in this
  repository.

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
  **Azure Communication Services** sends the resulting email alerts.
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

- Add the HTTP implementation of `OpportunityRepository` and
  `ComplianceDocumentRepository`, then switch `active-repository.ts`. Screens and
  hooks stay unchanged.
- Move validation and transition rules from the demo stores into shared domain
  modules used by API handlers. The pure modules in `apps/web/src/lib` are the
  first step.
- Add organization ownership and server-side authorization to every record.
- Convert metadata-only file fields into private Blob-backed document records.
- Add audit events before AI extraction, so extracted and confirmed values can
  be traced.
- Move the expiry rules into the scheduled Azure Function. The rules already live
  in the UI-independent `compliance-expiry.ts` module.
- Keep the localStorage workflow available only for explicit demo mode once
  production persistence exists.
