# Eldov BidOS Architecture

## Current Architecture

Eldov BidOS is currently a single Next.js frontend app in an npm workspace.

- Frontend: Next.js App Router under `apps/web/src/app`.
- Workspace: root `package.json` uses npm workspaces for `apps/*` and `packages/*`; only `apps/web` is active.
- UI system: Tailwind CSS, shadcn/ui components, lucide-react icons, and repository-specific Eldov visual conventions.
- State: client-side demo stores in `apps/web/src/lib/demo-opportunity-store.ts` and `apps/web/src/lib/demo-compliance-store.ts`.
- Seed data: centralized mock data in `apps/web/src/lib/mock-data.ts`.
- File workflows: metadata-only local file selections and one bundled public demo tender image.
- Backend: no production API, database, authentication, private storage, infrastructure code, or deployed cloud backend exists yet.

## Current Data Flow

```mermaid
flowchart LR
  User[Bid team user] --> NextApp[Next.js App Router frontend]
  NextApp --> MockData[mock-data.ts seed records]
  NextApp --> OppStore[demo-opportunity-store.ts]
  NextApp --> ComplianceStore[demo-compliance-store.ts]
  OppStore --> BrowserLocalStorage[(Browser localStorage)]
  ComplianceStore --> BrowserLocalStorage
  NextApp --> PublicDemoDoc[public demo tender image]
```

## Target Production Architecture

The target architecture is a cost-conscious AWS modular monolith before any microservice split.

- Next.js frontend hosted on AWS Amplify.
- Cognito for authentication, user pools, groups, and role mapping.
- API Gateway for HTTP API entry points.
- Modular TypeScript Lambda backend for opportunity, intake, compliance, assessment, task, approval, submission, document, notification, and audit modules.
- RDS PostgreSQL for the shared source of truth.
- RDS Proxy for Lambda database connection management.
- Private S3 buckets for tender documents, compliance documents, receipts, photographs, and derived processing artifacts.
- SQS queues for asynchronous OCR, extraction, notification, and long-running document processing.
- Textract for OCR.
- Bedrock for structured tender extraction.
- SES or approved provider for notifications.
- CloudWatch logs, metrics, dashboards, and alarms.
- GitHub Actions with OIDC for CI/CD.
- AWS CDK with TypeScript for infrastructure as code.

## Target Diagram

```mermaid
flowchart TB
  User[Authenticated Eldov user] --> Amplify[Next.js frontend on AWS Amplify]
  Amplify --> Cognito[Cognito auth]
  Amplify --> ApiGateway[API Gateway]
  ApiGateway --> Lambda[Modular TypeScript Lambda backend]
  Lambda --> RdsProxy[RDS Proxy]
  RdsProxy --> Postgres[(RDS PostgreSQL)]
  Lambda --> S3[(Private S3 document storage)]
  Lambda --> SQS[SQS processing queues]
  SQS --> Workers[Lambda workers]
  Workers --> Textract[Textract OCR]
  Workers --> Bedrock[Bedrock structured extraction]
  Workers --> S3
  Workers --> Postgres
  Lambda --> SES[SES notifications]
  Lambda --> CloudWatch[CloudWatch logs metrics alarms]
  Workers --> CloudWatch
  GitHub[GitHub Actions OIDC] --> CDK[AWS CDK TypeScript]
  CDK --> Amplify
  CDK --> Cognito
  CDK --> ApiGateway
  CDK --> Lambda
  CDK --> Postgres
  CDK --> S3
  CDK --> SQS
```

## Architecture Principles

- Modular monolith before microservices: keep domain modules together until scaling pressure proves a split is needed.
- One source of truth: production data belongs in PostgreSQL, not duplicated across browser stores, route fixtures, and API state.
- Explicit domain state transitions: opportunity stages, intake completion, compliance completion, assessment decisions, approval gates, readiness, and submission recording must be modeled and validated server-side.
- Server-side authorization: UI permissions are helpful but never sufficient.
- Human review of AI extraction: OCR and AI outputs are draft evidence until a human confirms them.
- Asynchronous document processing: OCR, extraction, and derived artifacts should run through queues with retry and failure states.
- Auditability: material production actions must create durable audit events.
- Tenant-ready organization scoping: every persisted business record must belong to an organization.
- Least privilege: IAM policies, S3 access, API authorization, and database access must be narrow by default.
- Infrastructure as code: cloud resources must be managed through AWS CDK, reviewed, and deployed through controlled workflows.
- Cost-conscious AWS usage: avoid provisioning unnecessary paid resources, keep development environments lightweight, and monitor usage.

## Current To Target Migration Notes

- Replace the browser demo stores with typed API clients while preserving existing workflow contracts.
- Move validation and transition rules from UI/store helpers into shared domain modules used by API handlers.
- Convert metadata-only file fields into private S3-backed document records.
- Introduce audit events before adding AI extraction, so extracted/confirmed values can be traced.
- Keep demo localStorage workflows available only for development or explicit demo mode once production persistence exists.
