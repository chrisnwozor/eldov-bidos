# Eldov BidOS — guide for coding agents

Read `README.md` and `docs/AWS_DEPLOYMENT_PLAN.md` first. The app is in `apps/web`;
also follow `apps/web/AGENTS.md` (Next.js 16 has breaking changes; check
`apps/web/node_modules/next/dist/docs/` before using an API).

## Rules

- npm only. TypeScript strict, no `any`.
- Validate every server action input with Zod. Check permissions in every server action
  (`assertCanEdit` / `assertAdmin`), not only in the UI.
- Database changes: edit `src/db/schema.ts`, then `npm run db:generate`; commit the migration.
- Business dates are `YYYY-MM-DD` strings in `APP_TIME_ZONE`; money is kobo (`bigint`).
- Documents are private: never serve files from `public/`.
- No secrets in source control. No fake production claims in docs.
- Before finishing: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` in `apps/web`.
- Never commit, push, deploy or merge unless asked.

## UI

Follow `.agents/skills/eldov-ui-design/SKILL.md`: navy sidebar, gold accent, compact
tables, status badges always with text, no page-level horizontal scroll.
Shared building blocks are in `src/components/ui.tsx`.
