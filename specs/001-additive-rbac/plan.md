# Implementation Plan: Additive RBAC

**Branch**: `001-additive-rbac` | **Date**: 2026-07-08 | **Spec**: [spec.md](./spec.md)

**Input**: Feature specification from `specs/001-additive-rbac/spec.md`

## Summary

Implement an additive role-based access control system where users can hold multiple roles simultaneously (`client`, `cuisto`, `driver`, `admin`), each with an independent lifecycle status (`pending`, `active`, `suspended`, `rejected`). The system uses a `user_roles` join table, a Supabase custom access token hook to inject active roles into the JWT, and a centralized proxy gateway (`proxy.ts`) to enforce role requirements across all route prefixes. An admin verification desk and user management portal enable approval, rejection, suspension, and reactivation of individual role rows. An immutable audit log records every status transition.

## Technical Context

**Language/Version**: TypeScript 5.x (strict mode) on Node.js LTS

**Primary Dependencies**: Next.js 16 (App Router), Supabase Auth + SSR (`@supabase/ssr`), Drizzle ORM, Zod 4

**Storage**: PostgreSQL 15+ (Supabase-managed)

**Testing**: Manual validation via quickstart scenarios (see [quickstart.md](./quickstart.md)). `npm run build` as quality gate.

**Target Platform**: Node.js server (Next.js self-hosted or Vercel)

**Project Type**: Multi-surface web service (REST API for mobile + server-rendered admin UI)

**Performance Goals**: <50ms middleware overhead per request; admin pages load in <2s

**Constraints**: Single `proxy.ts` file for all auth gating; no per-route auth checks; service-role client for all writes

**Scale/Scope**: Early-stage platform; ~100s of users initially

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Status | Notes |
|-----------|--------|-------|
| I. N-Layer Architecture | ✅ Pass | Schema in `lib/db/schema.ts`, queries in `lib/db/queries.ts`, mutations in `actions.ts` files, presentation in `app/` |
| II. Clean Code & SoC | ✅ Pass | Each file has a single responsibility; RBAC service logic separated from HTTP handling |
| III. API-First Multi-App | ✅ Pass | API routes return pure JSON; admin uses RSC; shared logic in `lib/` |
| IV. Type-Safe Data Contracts | ✅ Pass | Drizzle schema with `$inferSelect`/`$inferInsert` types; Zod schemas for API validation |
| V. Additive RBAC Security | ✅ Pass | This feature **implements** Principle V — `user_roles` table, JWT claims, proxy gateway |
| VI. Centralized Theming | ✅ Pass | Admin UI uses existing CSS variables and shadcn/ui components |
| VII. Navigable Folder Conventions | ✅ Pass | Files placed per canonical layout; API domains have own directories |

**Post-Phase-1 Re-check**: ✅ All gates still pass. No violations introduced.

## Project Structure

### Documentation (this feature)

```text
specs/001-additive-rbac/
├── plan.md              # This file
├── spec.md              # Feature specification
├── research.md          # Phase 0: technical decisions
├── data-model.md        # Phase 1: tables, enums, state transitions
├── quickstart.md        # Phase 1: validation scenarios
├── contracts/
│   ├── api-auth-apply.md        # POST /api/auth/apply contract
│   ├── api-auth-me.md           # GET /api/auth/me contract
│   └── admin-verification-users.md  # Admin server action contracts
└── tasks.md             # Phase 2 output (via /speckit-tasks)
```

### Source Code (repository root)

```text
chez-yemma/
├── supabase/migrations/
│   ├── 001_profiles_and_trigger.sql     # Existing — no changes
│   ├── 002_user_roles_rbac.sql          # NEW — user_roles table, enums, signup trigger
│   └── 003_custom_access_token_hook.sql # NEW — JWT hook, RLS policies, audit log
├── lib/db/
│   ├── schema.ts        # MODIFY — add userRoles, roleAuditLog tables + enums
│   ├── queries.ts       # MODIFY — add role query functions
│   ├── actions.ts       # NEW — role mutation functions (approve, reject, suspend, etc.)
│   └── index.ts         # No changes
├── lib/supabase/
│   ├── admin.ts         # NEW — service-role Supabase client for admin writes
│   ├── server.ts        # No changes
│   ├── middleware.ts     # No changes
│   └── client.ts        # No changes
├── lib/validators/
│   └── role.ts          # NEW — Zod schemas for role application, admin actions
├── lib/services/
│   └── role-service.ts  # NEW — business logic for role transitions + audit logging
├── proxy.ts             # MODIFY — add multi-role JWT-based gateway enforcement
├── app/api/auth/
│   ├── apply/route.ts   # NEW — POST /api/auth/apply
│   └── me/route.ts      # MODIFY — return profile + all role rows
├── app/api/client/      # NEW — empty namespace (middleware enforces access)
├── app/api/cuisto/      # NEW — empty namespace (middleware enforces access)
├── app/api/driver/      # NEW — empty namespace (middleware enforces access)
├── app/admin/(protected)/
│   ├── verification/
│   │   ├── page.tsx     # NEW — pending applications list
│   │   └── actions.ts   # NEW — approve/reject server actions
│   ├── users/
│   │   ├── page.tsx     # NEW — user management with role matrix
│   │   └── actions.ts   # NEW — suspend/reactivate server actions
│   └── actions.ts       # MODIFY — update getUserRole → check user_roles table
└── components/
    ├── verification-table.tsx  # NEW — pending applications table component
    └── user-roles-table.tsx    # NEW — user role matrix table component
```

**Structure Decision**: Uses the existing Next.js App Router layout with API routes under `app/api/` and admin pages under `app/admin/(protected)/`. No new top-level directories needed. All business logic in `lib/services/`, data access in `lib/db/`, validation in `lib/validators/` — consistent with the canonical folder structure in the constitution.
