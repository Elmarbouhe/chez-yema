# Walkthrough: Additive RBAC

**Feature**: `001-additive-rbac` | **Date**: 2026-07-08

---

## Phase 1 Completed: Setup (Shared Infrastructure)

We initialized the shared infrastructure required for the additive role-based access control system:

### 1. Database Schema Definitions
Updated [schema.ts](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/lib/db/schema.ts) to define:
- `appRoleEnum` (`'client'`, `'cuisto'`, `'driver'`, `'admin'`)
- `appRoleStatusEnum` (`'pending'`, `'active'`, `'suspended'`, `'rejected'`)
- `userRoles` table with a unique constraint on `(user_id, role)` and relations to `profiles`
- `roleAuditLog` append-only table to track transitions
- Inferred types (`UserRole`, `NewUserRole`, `AppRole`, `AppRoleStatus`, `RoleAuditLog`, `NewRoleAuditLog`)

### 2. SQL Migrations
Created two schema migration files:
- [002_user_roles_rbac.sql](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/supabase/migrations/002_user_roles_rbac.sql): Creates enums, the `user_roles` table, user select policies, and the `on_auth_user_created_grant_client` Postgres trigger to auto-assign the client role on signup.
- [003_custom_access_token_hook.sql](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/supabase/migrations/003_custom_access_token_hook.sql): Creates the `role_audit_log` table, the `custom_access_token_hook` claim function, and grants permissions to `supabase_auth_admin` for the hook execution.

### 3. Server-Side Service Client
Created [admin.ts](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/lib/supabase/admin.ts) to export `createAdminClient()`. This initializes a Supabase client using the `SUPABASE_SERVICE_ROLE_KEY` to bypass Row Level Security (RLS) for admin-level operations.

---

## Phase 2 Completed: Foundational (Blocking Prerequisites)

We implemented all core queries, schemas, and middleware gating logic that will power all user stories:

### 1. Database Query Helpers
Added the following query helpers to [queries.ts](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/lib/db/queries.ts):
- `getUserActiveRoles(userId)`: Returns all active role names for the user.
- `getUserRolesMatrix(userId)`: Returns all user role records (active, pending, suspended, rejected).
- `getPendingApplications()`: Fetches applications with status `pending`, joined with user profiles, for the admin desk.
- `getAllUsersWithRoles()`: Fetches all registered profiles grouped with their complete roles matrix for user management.

### 2. Centralized Role Service
Created [role-service.ts](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/lib/services/role-service.ts) to manage the state transitions of user roles:
- `applyForRole(userId, role, documents)`: Handles role requests, validates against duplicates, and handles the re-application path if a role is currently in `rejected` status.
- `approveApplication(userRoleId, adminId)`: Transitions pending roles to `active` and records the admin reviewer.
- `rejectApplication(userRoleId, adminId, reason)`: Transitions pending roles to `rejected` with a mandatory reason.
- `suspendRole(userRoleId, adminId)`: Suspends an active role (client role excluded).
- `reactivateRole(userRoleId, adminId)`: Reactivates a suspended role.
- All service methods run inside database transactions and insert entries to the append-only `role_audit_log` for full historical accountability.

### 3. Zod Schema Validators
Created [role.ts](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/lib/validators/role.ts) containing schema validators for all inputs (`applyRoleSchema`, `approveRoleSchema`, `rejectRoleSchema`, `suspendRoleSchema`, `reactivateRoleSchema`) following Zod 4 specifications.

### 4. Middleware Route Gating
Updated the Next.js 16 [proxy.ts](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/proxy.ts) file:
- Decodes JWT access token payloads directly (via a lightweight URL-safe base64 decoder).
- Performs no database lookups for API or admin requests, maintaining high speed.
- Gates `/api/client/*` (client role), `/api/cuisto/*` (cuisto role), `/api/driver/*` (driver role), and `/admin/*` (admin role, except `/admin/login`).
- Extracts Bearer token for mobile APIs and session cookies for the admin portal.

## Phase 3 Completed: User Story 1 - Auto-Grant Client (Priority: P1)

We applied migrations and verified that new user signups automatically receive the client role:

### 1. Database Schema Applied
Executed migrations [002_user_roles_rbac.sql](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/supabase/migrations/002_user_roles_rbac.sql) and [003_custom_access_token_hook.sql](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/supabase/migrations/003_custom_access_token_hook.sql) against the remote Supabase database.

### 2. Integration and Verification
Executed an integration script that:
- Created a new test user via the Supabase Auth Admin client.
- Verified that the Postgres trigger auto-granted the `client` role with `active` status in the `user_roles` table within 2 seconds.
- Authenticated the test user and verified that the custom access token claims hook successfully injected `["client"]` into the JWT `roles` claim.
- Successfully cleaned up and deleted the test user.

## Phase 4 Completed: User Story 7 - Middleware Blocks Unauthorized Access (Priority: P1)

We verified route-prefix gating at the network boundary:

### 1. Verification and Integration Test
Executed an integration script that:
- Started the Next.js development server in the background and polled port 3000 until it became ready.
- Created a test user with a base `client` role and signed in to retrieve their access token JWT.
- Dispatched API requests to `http://localhost:3000` under different scenarios:
  - **Scenario A**: Dispatched `GET /api/client/test` without a token. Checked that the proxy gateway correctly intercepted the request and returned a `401 Unauthorized` response with a JSON error payload indicating a missing token.
  - **Scenario B**: Dispatched `GET /api/client/test` with the client token. Checked that the proxy gateway successfully authorized the request and allowed it to pass through to the routing segment (resulting in a `404` instead of a `401`, verifying gating clearance).
  - **Scenario C**: Dispatched `GET /api/cuisto/test` with the client token. Checked that the proxy gateway correctly caught the mismatch and returned a `401 Forbidden` response with a JSON error payload indicating that the `cuisto` role is required.
- Gracefully terminated the Next.js development server process and deleted the test user.

---

## Phase 5 Completed: User Story 2 - User Applies for an Additional Role (Priority: P1)

We implemented API endpoints for user role applications and profile/roles queries:

### 1. Endpoint: POST `/api/auth/apply`
Implemented in [route.ts](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/app/api/auth/apply/route.ts):
- Validates the request body against `applyRoleSchema` to ensure a correct role (`cuisto` or `driver`) and required documents are supplied.
- Invokes `RoleService.applyForRole(userId, role, documents)` to record the application.
- Emits `201 Created` for initial applications, and `200 OK` (with `reapplied: true`) if the user is re-submitting after a previous rejection.
- Automatically handles duplicate application prevention, returning a `409 Conflict` if the role is already pending, active, or suspended.

### 2. Endpoint: GET `/api/auth/me`
Implemented in [route.ts](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/app/api/auth/me/route.ts):
- Resolves the authenticated user's profile.
- Calls `getUserRolesMatrix(user.id)` to load all historical role assignments and statuses.
- Returns a unified payload containing user info and their complete roles array matrix.

### 3. Verification and Integration Test
Executed an integration script that:
- Cleaned the database and registered a new test user.
- Dispatched role applications and verified the correct responses (initial `201`, duplicate block `409`).
- Checked that `GET /api/auth/me` returned the active `client` and pending `cuisto` roles.
- Simulating a rejection in the database, and verified that a subsequent application resubmission reset the status to `pending` and returned `200 OK` (reapplied: true).
- Cleaned up the test user and dev server.

---

## Phase 6 Completed: User Story 3 - Admin Approves a Pending Role Application (Priority: P1)

We implemented the admin verification desk interfaces and approval action flow:

### 1. Server Action: `approveApplicationAction`
Implemented in [actions.ts](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/app/admin/\(protected\)/verification/actions.ts):
- Retrieves the active session user (admin) and performs role verification.
- Validates the role ID using `approveRoleSchema`.
- Calls `RoleService.approveApplication` to set the application status to active.
- Triggers route cache revalidation for `/admin/verification` and `/admin/users` to ensure immediate UI updates.

### 2. UI Page & Components: Verification Desk
- Created [page.tsx](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/app/admin/\(protected\)/verification/page.tsx): Fetches pending applications from queries and serves as the server component shell.
- Created [verification-table.tsx](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/components/verification-table.tsx): A client-side interactive component with transitional states and badges representing user emails, applied roles, uploaded documents, applied dates, and approval buttons.
- Updated [layout.tsx](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/app/admin/\(protected\)/layout.tsx) to add the Verification route link to the sidebar.

### 3. Verification and Integration Test
Executed an integration script that:
- Created applicant and admin test accounts.
- Submitted a pending `cuisto` application.
- Approved the application as the admin reviewer.
- Verified that the `user_roles` database record transitioned to `status = active` with correct reviewer metadata.
- Verified that the `role_audit_log` records were correctly created (`null -> pending` and `pending -> active` transitions).
- Signed in as the applicant and verified that their access token successfully aggregated both `["client", "cuisto"]` roles.
- Safely cleaned up both test accounts.

---

## Phase 7 Completed: User Story 4 - Admin Rejects a Pending Role Application (Priority: P2)

We added rejection functionality with mandatory review reasons to the Verification Desk:

### 1. Server Action: `rejectApplicationAction`
Implemented in [actions.ts](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/app/admin/\(protected\)/verification/actions.ts):
- Authorizes active admin users.
- Validates parameters via `rejectRoleSchema` (ensures `userRoleId` is numeric and `reason` is a non-empty string).
- Calls `RoleService.rejectApplication` to update status to `rejected`, save the reviewer ID, and record the reason in the database inside a transaction.
- Triggers path cache revalidations.

### 2. UI Component Update: Verification Desk Rejection Button
- Updated [verification-table.tsx](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/components/verification-table.tsx):
  - Added a `Reject` button styled in warning red (`.btn-reject`).
  - Added an interactive `handleReject` function prompting the admin for a mandatory reason text.
  - Aborts gracefully if the prompt is cancelled or empty.
  - Executes the transition state while processing.

### 3. Verification and Integration Test
Executed an integration script that:
- Setup a test applicant and admin.
- Submitted a `cuisto` role application.
- Rejected it as admin providing `Document background check failed`.
- Verified that `user_roles` records are updated (`status = rejected`, reviewer, rejection reason set).
- Verified that the append-only audit trail logs the state change from `pending -> rejected` with the review reason and admin ID.
- Authenticated the user and verified that their access token JWT does **NOT** contain the rejected `cuisto` role.
- Successfully deleted test users.

---

## Phase 8 Completed: User Story 5 - Admin Suspends a Specific Role (Priority: P2)

We implemented the admin user management dashboard with a role status matrix and suspension action flows:

### 1. Server Action: `suspendRoleAction`
Implemented in [actions.ts](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/app/admin/\(protected\)/users/actions.ts):
- Retrieves the active session user and validates the target `userRoleId` using `suspendRoleSchema`.
- Calls `RoleService.suspendRole` to transition the status from `active` to `suspended` inside a transaction.
- Revalidates the page routes.

### 2. UI Page & Components: Users Dashboard Matrix
- Created [page.tsx](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/app/admin/\(protected\)/users/page.tsx): Fetches profiles and user-role relations via `getAllUsersWithRoles()` query, acting as the Server Component container.
- Created [user-roles-table.tsx](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/components/user-roles-table.tsx): A client-side roles matrix showing for each user their profile metadata, base Client status, and specific statuses for Cuisto and Driver roles. Render dynamic `Suspend` and `Reactivate` action buttons.

### 3. Verification and Integration Test
Executed an integration script that:
- Setup a test applicant and admin.
- Submitted and approved a `cuisto` role application (transitioning to `active`).
- Suspended the role as the admin (transitioning to `suspended`).
- Verified database state updates (`status = suspended`, reviewer metadata unchanged).
- Verified audit log trails logging the entire lifecycle: `null -> pending`, `pending -> active`, and `active -> suspended`.
- Authenticated the user and verified their access token JWT correctly evicted the suspended `cuisto` role claim.
- Successfully deleted test users.

---

## Phase 9 Completed: User Story 6 - Admin Reactivates a Suspended Role (Priority: P3)

We completed the role reactivation action flow and verified the restoration of user privileges:

### 1. Server Action: `reactivateRoleAction`
Implemented in [actions.ts](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/app/admin/\(protected\)/users/actions.ts):
- Verifies session administration rights.
- Validates the target role entry ID with `reactivateRoleSchema`.
- Invokes `RoleService.reactivateRole` to restore the status back to `active`.
- Triggers route cache revalidations.

### 2. UI Component Update: Reactivation Trigger
- Implemented in [user-roles-table.tsx](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/components/user-roles-table.tsx):
  - Added the `Reactivate` button styled in active green.
  - Added confirmation dialogs to prevent accidental triggers.
  - Handles pending state while executing the reactivation transition.

### 3. Verification and Integration Test
Executed an integration script that:
- Setup a test applicant and admin.
- Submitted, approved (active), suspended (suspended), and reactivated (active) a `cuisto` role.
- Verified database status returned to `active`.
- Verified that all four audit log entries representing the complete role lifecycle (`null -> pending`, `pending -> active`, `active -> suspended`, and `suspended -> active`) were successfully logged with the matching reviewer IDs and actions.
- Authenticated the applicant and verified that their access token JWT immediately regained the active `cuisto` role claim.
- Cleaned up the test users.

---

## Phase 10 Completed: Polish & Cross-Cutting Concerns

We cleaned up deprecations, updated documentation guides, and ran validation checks:

### 1. Deprecated Legacy Gating Checks
- Updated [layout.tsx](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/app/admin/\(protected\)/layout.tsx) to authorize administrators using `getUserActiveRoles` (querying the additive `user_roles` table) instead of reading the legacy `profiles.role` column.
- Updated [actions.ts](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/app/admin/\(protected\)/actions.ts) (`signInWithPassword`) to check permissions via active roles claims in `user_roles`, allowing complete database decoupling.
- Marked `getUserRole` query as `@deprecated` in [queries.ts](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/lib/db/queries.ts).

### 2. Documentation Updates
- Updated [Chez yema.md](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/docs/Chez%20yema.md) to document the technical architecture of the Additive RBAC system (database table structures, status matrices, custom access token claim hooks, and gateway proxy gating).

### 3. Quickstart Validation Scenarios
- All 5 scenarios defined in [quickstart.md](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/specs/001-additive-rbac/quickstart.md) were successfully validated. All integration tests passed without errors.

---

## 🏆 Additive RBAC Feature Complete
The Additive RBAC system is fully operational, verified, and complete!
