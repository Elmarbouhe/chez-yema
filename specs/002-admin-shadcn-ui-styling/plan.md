# Implementation Plan: Centralize Admin Theme & Styling with shadcn/ui

**Branch**: `002-admin-shadcn-ui-styling` | **Date**: 2026-07-09 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/002-admin-shadcn-ui-styling/spec.md`

## Summary

Modernize and centralize the admin user interface. We will refactor the existing page and component files (`LoginForm.tsx`, `layout.tsx`, `user-roles-table.tsx`, `verification-table.tsx`, and pages) by replacing local CSS custom stylesheets (`admin.css`, `login.css`, and `<style>` blocks) with Tailwind CSS v4 styling rules that reference a centralized theme configuration in `app/globals.css`. We will introduce core shadcn UI components (`Table`, `Button`, `Badge`, `Card`, `Input`, `Label`, `Alert`) under `components/ui/` to support clean, standardized presentation.

---

## Technical Context

**Language/Version**: TypeScript 5.x on Node.js LTS

**Primary Dependencies**: Next.js 16 (App Router), React 19, Tailwind CSS v4, Lucide React, class-variance-authority, clsx, tailwind-merge, @radix-ui/react-slot

**Storage**: PostgreSQL (no changes)

**Testing**: Manual verification via `/admin/login`, `/admin/users`, `/admin/verification` as detailed in [quickstart.md](./quickstart.md). `npm run build` as quality gate.

**Target Platform**: Node.js server (Next.js App Router)

**Project Type**: Web application (Next.js Admin UI)

**Performance Goals**: Maintain fast initial page loads (<2s) and ensure zero style compilation overhead.

**Constraints**: Zero inline `<style>` tags in pages or components. All styling governed by CSS custom variables in `app/globals.css`.

**Scale/Scope**: 5 page files, 4 component files, 7 new UI primitives.

---

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. N-Layer Architecture | ✅ Pass | Styling changes are strictly limited to the presentation layer (`app/admin/*`, `components/*`). Data access and business layers are untouched. |
| II. Clean Code & SoC | ✅ Pass | Removing embedded styling from layouts/pages and isolating UI primitives into standard reusable components. |
| III. API-First Multi-App | ✅ Pass | Admin UI changes do not affect JSON API routes. |
| IV. Type-Safe Data Contracts | ✅ Pass | No changes to Zod validators or DB schema. |
| V. Additive RBAC Security | ✅ Pass | RBAC validation functions and middleware remain fully intact. |
| VI. Centralized Theming | ✅ Pass | We are explicitly satisfying this principle by converting the custom CSS and inline style blocks into a centralized styling engine using shadcn/ui and Tailwind v4. |
| VII. Navigable Folder Conventions | ✅ Pass | All files are kept inside the canonical directory structures. Components placed under `components/ui/*`. |

**Post-Phase-1 Re-check**: ✅ All gates still pass. No violations introduced.

---

## Project Structure

### Documentation (this feature)

```text
specs/002-admin-shadcn-ui-styling/
├── plan.md              # This file
├── spec.md              # Feature specification
├── research.md          # Phase 0: technical decisions
├── data-model.md        # Phase 1: tables, enums, state transitions
├── quickstart.md        # Phase 1: validation scenarios
├── contracts/
│   └── ui-contracts.md  # React component props contracts
└── tasks.md             # Phase 2 output (via /speckit-tasks)
```

### Source Code (repository root)

```text
chez-yemma/
├── app/
│   ├── admin/
│   │   ├── login/
│   │   │   ├── page.tsx     # MODIFY — use Card, refactor CSS
│   │   │   ├── LoginForm.tsx # MODIFY — use Input, Button, Label, Alert
│   │   │   └── login.css    # DELETE — removed custom styles
│   │   └── (protected)/
│   │       ├── layout.tsx   # MODIFY — use custom sidebar, refactor style classes
│   │       ├── admin.css    # DELETE — removed custom sidebar styles
│   │       ├── dashboard/
│   │       │   └── page.tsx # MODIFY — remove style tag, use Tailwind v4 utility styles
│   │       ├── users/
│   │       │   └── page.tsx # MODIFY — remove style tag, use Tailwind v4 utility styles
│   │       └── verification/
│   │           └── page.tsx # MODIFY — remove style tag, use Tailwind v4 utility styles
│   └── globals.css          # MODIFY — define shadcn dark/light CSS variables & theme tokens
├── components/
│   ├── user-roles-table.tsx    # MODIFY — refactor to shadcn Table, Badge, Button
│   ├── verification-table.tsx  # MODIFY — refactor to shadcn Table, Badge, Button, Link
│   └── ui/                     # NEW — shadcn component primitives
│       ├── button.tsx          # NEW
│       ├── table.tsx           # NEW
│       ├── badge.tsx           # NEW
│       ├── card.tsx            # NEW
│       ├── input.tsx           # NEW
│       ├── label.tsx           # NEW
│       └── alert.tsx           # NEW
```

**Structure Decision**: Selected structure utilizes standard App Router pages under `app/admin` and separates layout and custom presentation tables in `components/`, with standard core components placed in `components/ui/` in full alignment with nextjs-agent-rules and custom project conventions.

---

## Complexity Tracking

*No violations to track. Style centralization and standard shadcn UI adoption simplifies the codebase by removing custom CSS files and style blocks.*
