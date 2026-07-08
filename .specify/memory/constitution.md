<!--
  ╔══════════════════════════════════════════════════════════════╗
  ║                    SYNC IMPACT REPORT                       ║
  ╠══════════════════════════════════════════════════════════════╣
  ║ Version Change: 0.0.0 (template) → 1.0.0 (initial)         ║
  ║                                                             ║
  ║ Modified Principles:                                        ║
  ║   - [PRINCIPLE_1_NAME] → I. N-Layer Architecture            ║
  ║   - [PRINCIPLE_2_NAME] → II. Clean Code & SoC               ║
  ║   - [PRINCIPLE_3_NAME] → III. API-First Multi-App            ║
  ║   - [PRINCIPLE_4_NAME] → IV. Type-Safe Data Contracts        ║
  ║   - [PRINCIPLE_5_NAME] → V. Additive RBAC Security           ║
  ║   - (NEW)              → VI. Centralized Theming             ║
  ║   - (NEW)              → VII. Navigable Folder Conventions   ║
  ║                                                             ║
  ║ Added Sections:                                             ║
  ║   - [SECTION_2] → Technology Stack Constraints              ║
  ║   - [SECTION_3] → Development Workflow                      ║
  ║                                                             ║
  ║ Removed Sections: None                                      ║
  ║                                                             ║
  ║ Templates Requiring Updates:                                ║
  ║   - .specify/templates/plan-template.md       ✅ reviewed   ║
  ║   - .specify/templates/spec-template.md       ✅ reviewed   ║
  ║   - .specify/templates/tasks-template.md      ✅ reviewed   ║
  ║   - README.md                                 ✅ reviewed   ║
  ║   - docs/Chez yema.md                         ✅ reviewed   ║
  ║                                                             ║
  ║ Follow-up TODOs: None                                       ║
  ╚══════════════════════════════════════════════════════════════╝
-->

# Chez Yema Constitution

## Core Principles

### I. N-Layer Architecture (NON-NEGOTIABLE)

The codebase MUST follow a strict N-Layer separation. Every feature
implementation MUST place code in the correct layer. Layers communicate
only downward (Presentation → Business Logic → Data Access). Upward or
cross-layer shortcuts are forbidden.

| Layer | Responsibility | Location |
|---|---|---|
| **Presentation (Controllers)** | HTTP handling, Zod input parsing, JSON responses (API routes). React Server Components and UI rendering (Admin web). Contains **zero** business logic. | `app/api/*` (Mobile/Web API), `app/admin/*` (Admin UI) |
| **Business Logic (Services)** | Core domain rules: margin calculations, driver dispatching, wallet ledger operations, role upgrades. Completely decoupled from HTTP request/response objects. | `lib/services/*` |
| **Data Access (Queries & Mutations)** | All database reads (`queries.ts`) and writes (`actions.ts`) using Drizzle ORM. The Service layer calls this layer; raw SQL outside this layer is forbidden. | `lib/db/*` |
| **Schema (Definitions)** | Table structures, enums, types, and relations using Drizzle ORM. No logic. | `lib/db/schema.ts` |

**Rationale**: Enforcing layer boundaries prevents business logic from
leaking into API handlers or UI components, making the codebase testable,
auditable, and refactorable without cascading changes.

### II. Clean Code & Separation of Concerns

Every file, function, and module MUST have a single, clear responsibility.

- **Single Responsibility**: One module = one reason to change. A service
  that calculates margins MUST NOT also handle HTTP response formatting.
- **No God Files**: If a file exceeds ~300 lines, it MUST be decomposed
  into focused sub-modules.
- **Explicit Dependencies**: All dependencies MUST be injected or imported
  at the top of the file. No hidden global state mutations.
- **Naming Conventions**: Files use `kebab-case`. Exported types use
  `PascalCase`. Functions and variables use `camelCase`. Database columns
  use `snake_case`.
- **Comments**: Code MUST be self-documenting. Comments are reserved for
  *why*, never *what*. All existing comments and docstrings unrelated to
  a code change MUST be preserved.

**Rationale**: Clean code principles reduce cognitive load when navigating
between apps and folders, which is critical for a multi-app monolith.

### III. API-First Multi-App Design

This monolith serves **four distinct consumer surfaces** from a single
Next.js App Router deployment:

| Surface | Type | Route Prefix | Consumers |
|---|---|---|---|
| **Client API** | REST JSON | `app/api/client/*` | Mobile app (Client) |
| **Cuisto API** | REST JSON | `app/api/cuisto/*` | Mobile app (Cuisto/Chef) |
| **Driver API** | REST JSON | `app/api/driver/*` | Mobile app (Driver) |
| **Admin Web** | Server-rendered UI | `app/admin/*` | Web browser (Admin) |

- API routes MUST return pure JSON. They MUST NOT return HTML or redirect.
- API routes MUST validate all input with Zod schemas before calling the
  Service layer.
- The Admin web app MUST use React Server Components for data fetching and
  Client Components only when interactivity is required.
- Shared business logic MUST live in `lib/services/*` and be consumed by
  both API routes and Admin server components—never duplicated.

**Rationale**: A clear route-prefix convention per consumer app makes the
folder structure instantly navigable and prevents accidental cross-app
coupling.

### IV. Type-Safe Data Contracts (NON-NEGOTIABLE)

- Every database table MUST be defined in `lib/db/schema.ts` using Drizzle
  ORM with exported `$inferSelect` and `$inferInsert` types.
- Every API endpoint MUST define its request and response shapes as Zod
  schemas, co-located in `lib/validators/*.ts`.
- Zod schemas MUST be the single source of truth for runtime validation.
  Manual `typeof` or `as` type assertions for external input are forbidden.
- TypeScript MUST be configured with `strict: true`. The `any` type is
  forbidden except in explicitly justified escape hatches documented with
  a `// eslint-disable-next-line` comment explaining the reason.

**Rationale**: End-to-end type safety from database schema through API
boundary eliminates an entire class of runtime errors and keeps mobile
app contracts in sync with the backend.

### V. Additive RBAC Security (NON-NEGOTIABLE)

- Roles are **additive, not exclusive**. A user's `app_metadata.roles`
  array can contain `['client']`, `['client', 'cuisto']`,
  `['client', 'driver']`, or `['client', 'cuisto', 'driver']`.
- The `client` role is assigned automatically by a database trigger on
  registration. It MUST NOT be manually assigned or removed.
- Role upgrades MUST go through the Admin verification flow via the
  Supabase Admin API. Direct database role mutations are forbidden.
- **Gateway enforcement**: `middleware.ts` MUST intercept all `/api/*` and
  `/admin/*` traffic, decode the JWT, and verify the `app_metadata.roles`
  array contains the required role before allowing the request to proceed.
- API routes MUST NOT perform their own auth checks; they MUST rely on
  the middleware gateway having already validated the request.

**Rationale**: Centralizing authorization in middleware ensures no endpoint
is accidentally left unprotected and the additive role model prevents
users from losing capabilities when they gain new ones.

### VI. Centralized Theming Engine

- All UI styling MUST be governed by CSS custom properties (variables)
  defined in `app/globals.css` and consumed via Tailwind CSS utility
  classes mapped to those variables (e.g., `bg-primary` →
  `var(--primary)`).
- **Hardcoding hex colors, RGB values, or pixel values directly in
  components is forbidden.** All visual tokens (colors, spacing scales,
  border radii, shadows) MUST reference the design system variables.
- Component libraries MUST use `shadcn/ui` primitives. Custom component
  creation is permitted only when no shadcn/ui primitive covers the use
  case.

**Rationale**: A variable-driven theme engine enables instant, app-wide
reskins and ensures visual consistency across the Admin web portal and
any future web surfaces.

### VII. Navigable Folder Conventions

The project folder structure MUST follow this canonical layout to enable
fast, predictable navigation:

```text
chez-yemma/
├── app/
│   ├── api/
│   │   ├── client/          # Client mobile API routes
│   │   ├── cuisto/          # Cuisto mobile API routes
│   │   ├── driver/          # Driver mobile API routes
│   │   └── auth/            # Shared auth callback routes
│   ├── admin/
│   │   ├── login/           # Admin login page
│   │   └── (protected)/     # Auth-gated admin pages
│   │       └── dashboard/   # Admin dashboard
│   ├── layout.tsx           # Root layout
│   ├── page.tsx             # Landing page
│   └── globals.css          # Design system variables
├── lib/
│   ├── db/
│   │   ├── schema.ts        # Drizzle table definitions
│   │   ├── queries.ts       # Read operations (Data Access)
│   │   ├── actions.ts       # Write operations (Mutations)
│   │   └── index.ts         # DB client singleton
│   ├── services/            # Business logic modules
│   ├── validators/          # Zod schemas for API contracts
│   ├── supabase/            # Supabase client helpers
│   └── utils/               # Pure utility functions
├── components/              # Reusable UI components (shadcn/ui)
├── docs/                    # Project documentation
├── supabase/                # Supabase migrations & config
└── public/                  # Static assets
```

- New features MUST place files in the correct directory per this layout.
- Route group folders (e.g., `(protected)`) MUST be used for auth-gated
  sections rather than per-route middleware checks.
- Each API domain (`client`, `cuisto`, `driver`) MUST have its own
  sub-directory under `app/api/`. Cross-domain route files are forbidden.

**Rationale**: A predictable, convention-driven folder structure is the
foundation for navigating a multi-app monolith quickly. Any developer
should be able to find any feature file in under 5 seconds.

## Technology Stack Constraints

The following technology choices are locked for the duration of the
current major version. Substitutions require a constitution amendment.

| Layer | Technology | Version Constraint |
|---|---|---|
| **Framework** | Next.js (App Router) | Latest stable |
| **Runtime** | Node.js | LTS channel |
| **Language** | TypeScript (strict) | 5.x+ |
| **Identity/Auth** | Supabase Auth | Managed service |
| **Database** | PostgreSQL (Supabase) | 15+ |
| **ORM** | Drizzle ORM | Latest stable |
| **UI Components** | shadcn/ui | Latest stable |
| **CSS Framework** | Tailwind CSS | v4 |
| **Validation** | Zod | Latest stable |

**Forbidden Technologies** (require constitution amendment to adopt):
- Alternative ORMs (Prisma, TypeORM, Sequelize)
- Alternative CSS frameworks (styled-components, Emotion, CSS Modules)
- Alternative state management (Redux, MobX, Zustand) — use React Server
  Components and URL state instead
- GraphQL — the project uses REST JSON APIs exclusively

## Development Workflow

### Code Organization Rules

1. **Schema changes** MUST be made in `lib/db/schema.ts` and accompanied
   by a Drizzle migration.
2. **Read operations** MUST be added to `lib/db/queries.ts`. Query
   functions MUST be reusable across multiple pages/endpoints.
3. **Write operations and side effects** MUST be implemented as Server
   Actions in the relevant `actions.ts` file.
4. **UI components** MUST be pure: receive data as props, contain no
   data-fetching logic, and be decoupled from server-side concerns.
5. **Page components** serve as orchestration shells: fetch data via
   query functions, handle loading/error states, and compose UI
   components.

### Commit & Branch Discipline

- Feature branches MUST follow the pattern: `feat/###-feature-name`.
- Commits MUST use conventional commit format: `type(scope): message`.
- Each commit MUST leave the application in a buildable, runnable state.

### Quality Gates

- `npm run build` MUST pass with zero errors before any merge.
- TypeScript strict mode violations MUST be resolved, not suppressed.
- Zod validation MUST cover all external input boundaries (API requests,
  form submissions, environment variables).

## Governance

This constitution is the supreme authority for all development decisions
in the Chez Yema project. It supersedes ad-hoc decisions, verbal
agreements, and outdated documentation.

- **Amendment Process**: Any principle change MUST be documented with a
  rationale, reviewed, and reflected in a version bump of this document.
  The Sync Impact Report (HTML comment at top) MUST be updated.
- **Versioning**: This constitution follows semantic versioning:
  - MAJOR: Principle removal or backward-incompatible governance change.
  - MINOR: New principle added or existing principle materially expanded.
  - PATCH: Clarifications, wording improvements, typo fixes.
- **Compliance Review**: Every feature spec, plan, and task list produced
  by Spec Kit MUST include a constitution compliance check before
  implementation begins.
- **Runtime Guidance**: For day-to-day development patterns, refer to
  `docs/Chez yema.md` as the project's source of truth document.

**Version**: 1.0.0 | **Ratified**: 2025-07-08 | **Last Amended**: 2025-07-08
