# Research: Additive RBAC

**Feature**: `001-additive-rbac` | **Date**: 2026-07-08

---

## R1: Supabase Custom Access Token Hook — Array-Valued Claims

### Decision
Use Supabase's official "Customize Access Token (JWT) Claims" hook, adapted to aggregate all `active` role rows into a `jsonb` array instead of the documented scalar approach.

### Rationale
- Supabase's docs demonstrate a single-role scalar claim. Our additive model requires an array (`["client", "cuisto"]`).
- The hook function receives the full `event` JSONB payload and can freely mutate `claims` — no Supabase restriction prevents array-valued custom claims.
- The hook runs inside the database as a `STABLE` PL/pgSQL function, so it benefits from connection-local caching and avoids external round-trips.
- The hook must be manually enabled in the Supabase Dashboard → Authentication → Hooks per environment. This is a **deploy-checklist item**, not automatable via migration.

### Alternatives Considered
| Alternative | Rejected Because |
|---|---|
| Store roles in `app_metadata` via Supabase Admin API | Requires a server-to-server call on every role change; stale until next token refresh anyway; duplicates the source of truth. |
| Client-side JWT decode + DB role fetch per request | Eliminates the gateway speed advantage; adds latency per request. |
| Supabase Edge Function as hook | Adds network hop and cold-start latency; PL/pgSQL in-database hook is faster and simpler. |

---

## R2: Proxy Gateway Role Enforcement Strategy (Next.js 16)

### Decision
Extend the existing `proxy.ts` (Next.js 16's replacement for `middleware.ts`) to decode the JWT `roles` array claim and enforce role requirements for all route prefixes. For **admin routes** (cookie-based session): extract the access token from the Supabase session cookie. For **API routes** (Bearer token from mobile): extract from the `Authorization` header.

### Rationale
- Next.js 16 renamed `middleware.ts` to `proxy.ts` and the exported function from `middleware` to `proxy`. The project already uses this convention.
- The proxy runs before route handlers, so it's the natural place for centralized auth gating — aligning with Constitution Principle V.
- The existing proxy already calls `updateSession()` and `getUserRole()`. The change replaces the single-role DB query with a JWT-claim-based check, removing the per-request DB call for admin routes and adding mobile API route coverage.
- The `roles` claim is embedded in the JWT by the custom access token hook, so decoding is a local operation — no DB round-trip needed.

### Alternatives Considered
| Alternative | Rejected Because |
|---|---|
| Per-route-handler auth checks | Violates Constitution Principle V ("API routes MUST NOT perform their own auth checks"). |
| Next.js route group layouts with server-side checks | Only covers admin pages, not API routes; doesn't cover mobile Bearer token flow. |
| External auth gateway (e.g., Nginx, Cloudflare Workers) | Over-engineered for current scale; adds operational complexity. |

### Key Implementation Detail
The proxy cannot use `jsonwebtoken` (requires Node crypto APIs that may not be available in all proxy runtimes). Instead, use `jose` (Web Crypto-based JWT verification) or a lightweight base64 decode of the JWT payload (since Supabase already verified the token via `getUser()`). Since the proxy already calls `supabase.auth.getUser()` which validates the token, we can safely decode the payload portion without re-verifying the signature.

---

## R3: Migration Strategy — From Single-Role `profiles.role` to Additive `user_roles` Table

### Decision
Create the `user_roles` table alongside the existing `profiles` table. Do **not** remove `profiles.role` in this migration — it will be deprecated and ignored by new code, then removed in a follow-up migration after verification.

### Rationale
- The existing `profiles` table has a `role` column (enum: `client`, `chef`, `driver`, `admin`). The new `user_roles` table supersedes it.
- Removing `profiles.role` in the same migration risks breaking any existing code that reads it. A two-phase approach is safer:
  1. **This feature**: Add `user_roles`, `role_audit_log`, the signup trigger, and the JWT hook. All new code reads from `user_roles`. `profiles.role` is no longer written to but remains in the schema.
  2. **Follow-up**: After all consumers are verified to use `user_roles`, drop `profiles.role` in a separate migration.
- The existing enum is `role` with value `'chef'`; the spec uses `'cuisto'`. Decision: use `'cuisto'` in the new `app_role` enum for the `user_roles` table, as it matches the business domain terminology and route prefixes (`/api/cuisto/*`).

### Alternatives Considered
| Alternative | Rejected Because |
|---|---|
| Rename existing `role` enum values in-place | PostgreSQL enum value renaming is complex and risky in production. |
| Migrate data from `profiles.role` to `user_roles` in the same migration | Adds complexity; existing users are all test/dev data at this stage. A seed script is simpler. |

---

## R4: Audit Log Design

### Decision
Create a `role_audit_log` table with insert-only access. No update/delete policies. Writes happen via a service-role Supabase client (bypassing RLS) in the same server action that modifies `user_roles`.

### Rationale
- An append-only table with no UPDATE/DELETE RLS policies guarantees immutability at the database level.
- Writing the audit log entry in the same transaction as the role status change ensures consistency.
- The service-role client is already used for admin write operations, so no new auth pattern is needed.

### Alternatives Considered
| Alternative | Rejected Because |
|---|---|
| PostgreSQL trigger on `user_roles` to auto-insert audit rows | Triggers hide side effects; harder to include `actor_id` and `reason` since they're not columns on `user_roles`. |
| Application-level logging (e.g., structured logs to an observability platform) | Not queryable for admin UI; not durable enough for compliance. |

---

## R5: Existing Enum Terminology — `chef` vs `cuisto`

### Decision
The new `app_role` enum will use `cuisto` (not `chef`). The old `role` enum on `profiles` will be left as-is (`chef`) until the deprecation migration removes it.

### Rationale
- The spec, constitution, and route prefixes all use `cuisto` consistently.
- The `profiles.role` enum with `chef` is legacy and will be deprecated.
- No runtime code will reference both enums simultaneously — new code reads `user_roles.role` (type `app_role`), old code that read `profiles.role` (type `role`) will be updated.
