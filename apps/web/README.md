# Eldov BidOS

Eldov BidOS is a bid-operations workspace for Nigerian government procurement.
It helps a bid team track tender opportunities, review tender intake data,
check statutory compliance evidence, match eligibility requirements, assess bid
viability, coordinate preparation tasks, collect approvals, and record
submissions.

> **Status: interactive prototype.** All business data lives in the browser
> (`localStorage`) or in bundled seed data. There is no backend, database,
> authentication, private document storage, OCR/AI extraction or deployed cloud
> infrastructure yet. See [Demo-only vs real](#demo-only-vs-real).

## Technology

- Next.js 16 App Router with React 19 and TypeScript strict mode
- Tailwind CSS and shadcn/ui-style components
- React Hook Form and Zod for form validation
- Vitest and React Testing Library for tests
- npm workspaces (only `apps/web` is active)

## Run locally

Requirements: Node.js 20+ and npm.

```bash
# From the repository root
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

Optional configuration:

```bash
cp apps/web/.env.example apps/web/.env.local
```

| Variable | Default | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_APP_ENV` | `development` | Environment label (`development`, `staging`, `production`). |
| `NEXT_PUBLIC_DATA_SOURCE` | `local` | `local` uses the browser demo stores. `api` is reserved for the future HTTP repositories and is not implemented. |
| `NEXT_PUBLIC_API_BASE_URL` | empty | Base URL for the future backend API. |

Never put secrets in `NEXT_PUBLIC_*` variables. They are visible in the browser.

## Scripts

Run these from the repository root:

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Next.js development server. |
| `npm run build` | Create a production build. |
| `npm run start` | Start the production build. |
| `npm run lint` | Run ESLint for the web app. |
| `npm test` | Run the Vitest suite once. |
| `npm run test:watch --workspace=web` | Run Vitest in watch mode. |
| `npm run typecheck --workspace=web` | Run `tsc --noEmit`. |

## Project structure

```text
.
├── apps/web/
│   ├── public/demo-documents/        # Bundled demo tender image
│   └── src/
│       ├── app/                      # App Router pages and route shells
│       ├── components/               # Layout, dashboard, opportunity,
│       │                             # compliance, assessment and submission UI
│       ├── lib/
│       │   ├── data/                 # Data-access contract and hooks
│       │   │   ├── repository.ts     # Opportunity/document interfaces
│       │   │   ├── active-repository.ts  # Single backend swap point
│       │   │   ├── local-*-repository.ts # localStorage implementations
│       │   │   └── hooks.ts          # useOpportunities, useComplianceDocuments
│       │   ├── assessment-scoring.ts # Pure weighted scoring rules
│       │   ├── compliance-expiry.ts  # Pure document expiry rules
│       │   ├── compliance-review-matching.ts
│       │   ├── opportunity-workflow.ts # Pure stage transitions
│       │   ├── submission-readiness.ts # Pure approval/checklist gates
│       │   ├── intake-review-defaults.ts
│       │   ├── env.ts                # Validated public configuration
│       │   ├── demo-opportunity-store.ts # Demo localStorage implementation
│       │   ├── demo-compliance-store.ts
│       │   └── mock-data.ts          # Seed records for the demo
│       └── test/setup.ts             # Vitest + jest-dom setup
├── docs/                             # Architecture, roadmap and status
├── package.json                      # npm workspace root
└── AGENTS.md                         # Repository engineering rules
```

### Data-access boundary

Pages and components do not import the demo stores or `mock-data.ts`. They use
the hooks in `apps/web/src/lib/data`:

```ts
const { state, isHydrated, createOpportunity } = useOpportunities()
const { state: complianceState } = useComplianceDocuments()
```

The contract is defined in `src/lib/data/repository.ts`. The active
implementation is chosen in `src/lib/data/active-repository.ts`. To move to a
backend later, implement the same interfaces over HTTP and change that one file.

Pure domain rules (expiry, scoring, matching, readiness and stage transitions)
do not import React or browser APIs, so a server job or Azure Function can reuse
them.

## Tests

```bash
npm test
```

Coverage includes:

- localStorage hydration, validation and default repair
- opportunity stage transitions
- compliance document expiry status and 7/14/30-day windows
- compliance requirement matching, scoring and blockers
- weighted assessment scoring and recommendation thresholds
- submission approval blockers, checklist gates and readiness

## Demo-only vs real

| Area | Current prototype | Production plan |
| --- | --- | --- |
| Data | Browser `localStorage` demo stores | Azure Database for PostgreSQL Flexible Server |
| Backend | None (client-only repository) | HTTP API on Azure Container Apps |
| Authentication | None | Microsoft Entra External ID |
| Documents | Filename metadata only; one bundled demo image | Private Azure Blob Storage |
| Tender extraction | Manually reviewed demo values | Azure AI Document Intelligence + Azure OpenAI, with human review |
| Compliance matching | Deterministic keyword/category rules | Server-side rules over persisted evidence |
| Notifications | None | Azure Functions timer trigger + Azure Communication Services |
| Monitoring | None | Application Insights / Log Analytics |
| Infrastructure | None in this repository | Terraform, managed separately by the project owner |

The dashboard, opportunities, intake review, compliance vault, compliance
review, assessment, tasks, approvals, checklist and submission recording
workflows are functional in the browser. They are not production-ready because
data is browser-local, documents are metadata only, and there is no server-side
identity or authorization.

## Documentation

- [Project status](../../docs/PROJECT_STATUS.md)
- [Product roadmap](../../docs/PRODUCT_ROADMAP.md)
- [Architecture](../../docs/ARCHITECTURE.md)
- [Engineering rules](../../AGENTS.md)
