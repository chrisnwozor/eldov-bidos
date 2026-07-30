---
name: eldov-ui-design
description: Design, implement, review, and improve professional enterprise UI for Eldov BidOS, a Nigerian government bid and contract management platform. Use when asked to create or redesign Eldov pages, improve visual quality, fix responsive layouts, review screenshots, build dashboards, tables, forms, or workflows, or polish an existing page.
---

# Eldov UI Design

## Overview

Use this skill to make Eldov BidOS feel like a serious procurement and contract-management product: trustworthy, efficient, readable, and audit-ready. Favor modern enterprise SaaS quality comparable to Linear, Ramp, Stripe Dashboard, and contemporary ERP tools without copying their brand styles.

## Required Workflow

1. Inspect the existing design system and page structure before deciding on changes.
2. Review any supplied screenshots before editing.
3. Identify visual, usability, responsive, overflow, clipping, alignment, and hierarchy problems.
4. Present a short redesign plan. If the user has already asked for implementation, proceed after stating the plan; if the user asked for review or approval first, wait.
5. Implement the design using the existing application patterns.
6. Run the application in a browser.
7. Test desktop widths at 1366px, 1440px, and 1920px, plus a representative mobile width.
8. Check for page-level horizontal scrolling, clipped text, hidden actions, table overflow, broken sticky layout, and sidebar/content width mistakes.
9. Iterate until the screen is polished and coherent.
10. Run `npm run lint` and `npm run build`.

## Design Standard

- Use a modern enterprise SaaS visual language with restrained confidence, not a marketing page.
- Use Inter or Geist Sans for application text. Do not use serif fonts.
- Use dark navy navigation with a restrained gold accent.
- Use neutral page backgrounds and calm surfaces.
- Use compact, information-dense layouts with clear scanning paths.
- Establish obvious page headers, hierarchy, section boundaries, and primary actions.
- Align content consistently across headers, filters, tables, forms, and detail panels.
- Use professional data tables with clear columns, readable density, sticky or persistent controls when useful, and horizontal scrolling only inside the table container.
- Use subtle borders and shadows. Avoid heavy cards, glow effects, glassmorphism, and decorative visual noise.
- Ensure status colors always include text labels, never color alone.
- Do not use gradients, emoji, oversized cards, unnecessary illustrations, or generic AI-generated dashboard styling.

## Layout Rules

- Prevent page-level horizontal scrolling.
- Include the sidebar width correctly in the main content layout.
- Let wide tables scroll inside their own containers when necessary.
- Make content fit cleanly at 1366px, 1440px, and 1920px desktop widths.
- Use a mobile drawer for navigation.
- Keep collapsed sidebar items accessible with tooltips and semantic labels.
- Use consistent maximum widths and responsive page padding.
- Keep important actions visible inside the viewport at all supported widths.
- Define stable dimensions for fixed-format UI such as sidebars, toolbars, table actions, cards, counters, and tabs so content changes do not shift the layout.
- Verify that text fits inside buttons, badges, cells, headers, and cards without overlap or truncation unless truncation is deliberate and accessible.

## Engineering Rules

- Use Next.js App Router and TypeScript strict mode.
- Use Tailwind CSS, existing `shadcn/ui` components, and `lucide-react` icons.
- Reuse existing components and local patterns before creating new abstractions.
- Prefer server components by default. Add client components only for required interactivity.
- Do not use `any` types.
- Do not duplicate design tokens. Use existing tokens; if tokens are missing, add centralized semantic tokens instead of one-off colors.
- Preserve working business logic when redesigning UI. Do not rewrite data flow, routing, forms, authorization, or mutations unless the UI task requires it.
- Use accessible semantic HTML, visible focus states, keyboard-reachable controls, and meaningful `aria-label` text for icon-only controls.
- Keep components reusable when the same dashboard, table, form, shell, or status pattern appears in more than one place.

## Inspection Checklist

Start by checking:

- `app/`, route groups, layouts, and page files for App Router structure.
- Existing shell, sidebar, header, breadcrumb, page-title, and navigation components.
- `components/ui/` for available `shadcn/ui` primitives.
- Tailwind config, global CSS, theme tokens, font setup, and shared utility helpers.
- Existing dashboard, table, form, status badge, empty state, modal, drawer, and filter patterns.
- Current lint, build, and package scripts.

## Screenshot Review Format

For screenshot reviews, report:

- Visual problems.
- Usability problems.
- Responsive problems.
- Exact components or files that require changes when identifiable.
- Proposed solution.

Keep screenshot review findings specific and actionable. Mention exact layout failures such as clipped actions, incorrect sidebar offset, table overflow, weak hierarchy, inconsistent padding, misaligned controls, inaccessible icon-only buttons, or status colors without text.

## Implementation Guidance

- Treat dashboards as operational workspaces, not landing pages.
- Keep card radii modest and surfaces quiet.
- Use icon buttons for clear tool actions and pair unfamiliar icons with tooltips.
- Use tabs, segmented controls, selects, filters, search inputs, pagination, drawers, dialogs, and status badges according to their standard UI meanings.
- Prefer dense but readable rows, aligned numeric columns, clear empty states, and deterministic loading states.
- Use gold sparingly for active state, key accent, or procurement-specific emphasis; do not let it dominate the UI.
- Make Nigerian government procurement workflows feel credible: surface identifiers, dates, statuses, owners, values, approvals, audit context, and next actions clearly.
- Preserve the user's existing data model and wording unless the task explicitly includes product copy changes.
