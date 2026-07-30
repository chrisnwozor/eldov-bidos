# Eldov BidOS Engineering Workflow

## Multi-Agent Flow

User gives one high-level business goal
-> Engineering Manager calls `product_architect`
-> Engineering Manager creates a dependency-aware work plan
-> Engineering Manager delegates distinct file ownership
-> `frontend_engineer` and `backend_data_engineer` may work in parallel only when files do not overlap
-> `cloud_devops_engineer` is used only when infrastructure is involved
-> `test_engineer` validates the implementation
-> `security_integration_reviewer` reviews the complete diff
-> the appropriate implementation agent fixes valid findings
-> npm validation commands run
-> final diff is reviewed
-> pull request is prepared
-> human approves merge

## Engineering Manager Duties

- Read `AGENTS.md`, project status, roadmap, architecture, and relevant source before substantial work.
- Call `product_architect` first for feature work or roadmap-impacting changes.
- Select only the agents required for the task.
- Assign clear file ownership before parallel work.
- Never let two agents modify the same files concurrently.
- Keep unrelated refactors out of feature work.
- Run `npm run lint` and `npm run build` from the repository root before completion.
- Run relevant test scripts when they exist.
- Review the final diff before reporting completion.

## Branch Naming

- Feature branches: `feature/<short-business-goal>`.
- Bug fixes: `fix/<short-defect>`.
- Documentation/configuration: `docs/<short-topic>` or `chore/<short-topic>`.
- Infrastructure: `infra/<short-change>`.
- Use lowercase kebab-case.
- Do not push directly to `main`.

## Commit Conventions

- Use small, reviewable commits when commits are explicitly requested.
- Use conventional prefixes where practical: `feat:`, `fix:`, `docs:`, `chore:`, `test:`, `refactor:`, `infra:`.
- Keep commit messages business-readable.
- Do not commit, push, deploy, or merge unless explicitly requested by the user.

## Pull Request Requirements

Each pull request must include:

- Business goal.
- Scope summary.
- Agents used.
- File ownership/delegation summary.
- Screenshots or recordings for meaningful UI changes.
- Acceptance criteria and how they were verified.
- Validation commands and results.
- Test coverage added or intentionally deferred.
- Security/integration review findings and resolutions.
- Remaining limitations or known risks.

## Concurrency Rules

- Parallel work is allowed only when tasks and file ownership are independent.
- No simultaneous editing of the same files.
- Shared types, stores, domain modules, and route contracts must be coordinated by the Engineering Manager before implementation begins.
- If a shared file must change, pause dependent parallel work until ownership is reassigned.

## ADR Rules

Create an ADR when a change:

- Introduces or changes backend architecture.
- Changes persistence, tenancy, authorization, or audit design.
- Adds cloud services or cross-account deployment patterns.
- Changes the opportunity workflow state model.
- Introduces AI/OCR processing or changes human-review boundaries.
- Creates a long-lived integration with a third-party service.
- Makes a trade-off that future agents need to understand.

## Cloud Approval Rules

The `cloud_devops_engineer` requires explicit human approval before:

- Creating, updating, or deleting production resources.
- Deploying to production.
- Changing IAM trust relationships or privilege boundaries.
- Changing public/private access on document storage.
- Adding paid resources with non-trivial recurring cost.
- Rotating or touching production secrets.

## Failed Or Conflicting Agent Work

- Stop and inspect the failing diff before retrying.
- Preserve user changes and unrelated work.
- Reassign ownership if two agents need the same file.
- Keep reproducible failure details: command, output summary, affected files, and suspected root cause.
- Fix valid failures in the smallest responsible module.
- Do not delete or weaken tests just to pass validation.
- Escalate only when the same blocker repeats and meaningful progress cannot continue without human input.

## Standard Validation

Run from the repository root:

```bash
npm run lint
npm run build
```

When test scripts are added, run the relevant npm test command for the changed area.
