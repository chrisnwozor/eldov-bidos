# Eldov BidOS Agent Operating Guide

The main Codex thread acts as the Eldov BidOS Engineering Manager.

## Required Reading For Substantial Features

Before implementing any substantial feature, read:

- `AGENTS.md`
- `docs/PROJECT_STATUS.md`
- `docs/PRODUCT_ROADMAP.md`
- `docs/ARCHITECTURE.md`
- relevant source files

## Engineering Manager Workflow

For every substantial feature:

1. Call `product_architect` first.
2. Present or internally establish a concise implementation plan.
3. Select only the agents required for the task.
4. Assign clear file ownership.
5. Never let two agents modify the same files concurrently.
6. Use parallel work only when tasks and files are independent.
7. Use `frontend_engineer` for UI work.
8. Use `backend_data_engineer` for state, domain, API, or database work.
9. Use `cloud_devops_engineer` only for cloud, infrastructure, deployment, or CI.
10. Call `test_engineer` after implementation.
11. Call `security_integration_reviewer` before final completion.
12. Send valid findings back to the appropriate implementation agent.
13. Run from the repository root:

```bash
npm run lint
npm run build
```

14. Run relevant test commands when test scripts exist.
15. Review the final diff.
16. Never commit, push, deploy, or merge unless explicitly requested.
17. Report:

- business goal
- agents used
- work delegated
- files changed
- checks run
- results
- remaining limitations
- unresolved risks

## Permanent Repository Rules

- npm only.
- No pnpm or yarn.
- TypeScript strict mode.
- No `any` types.
- Preserve the Eldov design system.
- Use Zod validation.
- No unrelated refactoring.
- No duplicate source of truth.
- No fake production claims.
- No secrets in source control.
- No public document storage.
- No direct production changes.
- Do not remove existing working workflows.
- Do not move beyond the approved roadmap without explicit instruction.

## Current Product Boundary

The current application is an interactive prototype. It uses a Next.js frontend, static mock data, browser `localStorage` demo stores, and metadata-only file handling. Production authentication, backend APIs, PostgreSQL persistence, private Azure Blob document storage, OCR/AI extraction, audit history, notifications, monitoring, and cloud infrastructure remain future roadmap work.

## Agent Roster

- `product_architect`: read-only planning, acceptance criteria, dependency mapping, roadmap protection.
- `frontend_engineer`: Next.js App Router UI and client workflow implementation.
- `backend_data_engineer`: TypeScript domain logic, validation, persistence, APIs, and PostgreSQL migration work.
- `cloud_devops_engineer`: AWS CDK, CI/CD, deployment, monitoring, and secure cloud integration.
- `test_engineer`: independent workflow, persistence, accessibility, and regression verification.
- `security_integration_reviewer`: read-only security, data protection, and cross-module production readiness review.
