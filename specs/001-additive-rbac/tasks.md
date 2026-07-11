# Tasks: Additive RBAC

**Input**: Design documents from `/specs/001-additive-rbac/`

**Prerequisites**: [plan.md](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/specs/001-additive-rbac/plan.md) (required), [spec.md](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/specs/001-additive-rbac/spec.md) (required), [research.md](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/specs/001-additive-rbac/research.md), [data-model.md](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/specs/001-additive-rbac/data-model.md), [contracts/](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/specs/001-additive-rbac/contracts/)

**Tests**: Custom test framework or automated testing is not requested; validation will be performed manually using [quickstart.md](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/specs/001-additive-rbac/quickstart.md) scenarios.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing of each story.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (e.g., US1, US2, US3, US7)
- Include exact file paths in descriptions

## Path Conventions

- **Next.js monorepo application**: source code paths are relative to `chez-yemma/` root

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Database schema creation, migration setup, and service client helpers

- [x] T001 Update database schema definitions to define userRoles and roleAuditLog tables in [schema.ts](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/lib/db/schema.ts)
- [x] T002 Create migration for user roles schema in [002_user_roles_rbac.sql](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/supabase/migrations/002_user_roles_rbac.sql)
- [x] T003 Create migration for custom claims hook and grants in [003_custom_access_token_hook.sql](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/supabase/migrations/003_custom_access_token_hook.sql)
- [x] T004 [P] Create Supabase service-role client helper in [admin.ts](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/lib/supabase/admin.ts)

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core data query helpers, centralized role validation logic, and gating validators

**⚠️ CRITICAL**: No user story implementation can begin until this phase is complete

- [x] T005 Implement user roles query functions (matrix and active roles) in [queries.ts](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/lib/db/queries.ts)
- [x] T006 Implement role change and audit log business logic service in [role-service.ts](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/lib/services/role-service.ts)
- [x] T007 [P] Create Zod input validation schemas for role mutations in [role.ts](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/lib/validators/role.ts)
- [x] T008 Update middleware token validation and gating in [proxy.ts](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/proxy.ts)

**Checkpoint**: Foundation ready - user story implementation can now begin

---

## Phase 3: User Story 1 - New User Gets Client Role Automatically (Priority: P1) 🎯 MVP

**Goal**: Assign the base 'client' role to new users automatically on registration via DB trigger.

**Independent Test**: Register a new user in Supabase, verify they have the active client role in `user_roles`, and verify their JWT contains `["client"]` (Scenario 1 of `quickstart.md`).

### Implementation for User Story 1

- [x] T009 [US1] Apply database migration for user roles enums, table, and trigger in [002_user_roles_rbac.sql](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/supabase/migrations/002_user_roles_rbac.sql)
- [x] T010 [US1] Apply database migration for custom access token hook in [003_custom_access_token_hook.sql](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/supabase/migrations/003_custom_access_token_hook.sql)
- [x] T011 [US1] Manually verify signup trigger and client role auto-assignment per [quickstart.md](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/specs/001-additive-rbac/quickstart.md) Scenario 1

**Checkpoint**: User Story 1 is fully functional. New users are automatically registered as clients.

---

## Phase 4: User Story 7 - Middleware Blocks Unauthorized Access (Priority: P1)

**Goal**: Enforce route-prefix gating based on the decoded roles in the JWT.

**Independent Test**: Request `/api/cuisto/*` with client-only token (verify 401), request with cuisto token (verify 200/404), request `/admin/*` without admin role (verify redirect) (Scenario 4 of `quickstart.md`).

### Implementation for User Story 7

- [x] T012 [US7] Implement route gating logic and claim checks in [proxy.ts](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/proxy.ts)
- [x] T013 [US7] Verify gateway route protection and error/redirection outcomes per [quickstart.md](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/specs/001-additive-rbac/quickstart.md) Scenario 4

**Checkpoint**: Middleware gating is active. Route security is enforced at the network boundary.

---

## Phase 5: User Story 2 - User Applies for an Additional Role (Priority: P1)

**Goal**: Allow users to submit cuisto/driver applications, preventing duplicates, but allowing re-application if previously rejected.

**Independent Test**: Authenticate as a client, submit application to `POST /api/auth/apply` with documents (verify 201/pending), try applying again (verify 409), fetch profile roles at `GET /api/auth/me` (Scenario 2 of `quickstart.md`).

### Implementation for User Story 2

- [x] T014 [US2] Implement API route handler for role applications in [route.ts](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/app/api/auth/apply/route.ts)
- [x] T015 [US2] Implement API route handler for profile/roles fetch in [route.ts](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/app/api/auth/me/route.ts)
- [x] T016 [US2] Verify application creation, duplicate checks, and re-application updates per [quickstart.md](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/specs/001-additive-rbac/quickstart.md) Scenario 2

**Checkpoint**: Application system is live. Clients can submit and inspect additional role requests.

---

## Phase 6: User Story 3 - Admin Approves a Pending Role Application (Priority: P1)

**Goal**: Enable administrators to approve pending roles, which flags them active and refreshes the user's JWT roles.

**Independent Test**: Admin logs in, views `/admin/verification`, approves a pending role, verify applicant's JWT is updated on next refresh and audit logs are recorded (Scenario 3 of `quickstart.md`).

### Implementation for User Story 3

- [x] T017 [US3] Implement verification page skeleton in [page.tsx](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/app/admin/\(protected\)/verification/page.tsx)
- [x] T018 [P] [US3] Create pending applications table component in [verification-table.tsx](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/components/verification-table.tsx)
- [x] T019 [US3] Create verification approval server action in [actions.ts](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/app/admin/\(protected\)/verification/actions.ts)
- [x] T020 [US3] Verify role activation, audit logging, and updated JWT claims per [quickstart.md](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/specs/001-additive-rbac/quickstart.md) Scenario 3

**Checkpoint**: Approvals are operational. Admins can transition users to new active roles.

---

## Phase 7: User Story 4 - Admin Rejects a Pending Role Application (Priority: P2)

**Goal**: Enable administrators to reject pending applications with a mandatory reason.

**Independent Test**: Admin logs in, rejects application with reason, verifies status transitions to rejected and user is blocked from gaining the role.

### Implementation for User Story 4

- [x] T021 [US4] Add rejection input and reason collection to verification component in [verification-table.tsx](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/components/verification-table.tsx)
- [x] T022 [US4] Create rejection server action in [actions.ts](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/app/admin/\(protected\)/verification/actions.ts)
- [x] T023 [US4] Verify rejection flow, reason storage, and audit logs

**Checkpoint**: Rejections are operational. Admins can deny applications with auditable reasons.

---

## Phase 8: User Story 5 - Admin Suspends a Specific Role (Priority: P2)

**Goal**: Allow administrators to suspend an active role (except client) from the user matrix without affecting other active roles.

**Independent Test**: Admin suspends cuisto role on `/admin/users`, applicant retains client access but loses cuisto access on next token refresh (Scenario 5 of `quickstart.md`).

### Implementation for User Story 5

- [x] T024 [US5] Implement admin users list dashboard in [page.tsx](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/app/admin/\(protected\)/users/page.tsx)
- [x] T025 [P] [US5] Create user roles status matrix component in [user-roles-table.tsx](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/components/user-roles-table.tsx)
- [x] T026 [US5] Create role suspension server action in [actions.ts](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/app/admin/\(protected\)/users/actions.ts)
- [x] T027 [US5] Verify suspension flow, role isolation, and audit logging per [quickstart.md](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/specs/001-additive-rbac/quickstart.md) Scenario 5

**Checkpoint**: Suspensions are operational. Admins can revoke access with high precision.

---

## Phase 9: User Story 6 - Admin Reactivates a Suspended Role (Priority: P3)

**Goal**: Allow administrators to reactivate previously suspended roles.

**Independent Test**: Admin reactivates suspended cuisto role on `/admin/users`, applicant regains cuisto access on next token refresh.

### Implementation for User Story 6

- [x] T028 [US6] Add reactivation control buttons to users component in [user-roles-table.tsx](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/components/user-roles-table.tsx)
- [x] T029 [US6] Create role reactivation server action in [actions.ts](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/app/admin/\(protected\)/users/actions.ts)
- [x] T030 [US6] Verify reactivation flow, role restoration, and audit logging

**Checkpoint**: Reactivation is operational. Suspended users can safely return to active status.

---

## Phase 10: Polish & Cross-Cutting Concerns

**Purpose**: Deprecation cleanup, final validation tests, and documentation updates

- [x] T031 Deprecate legacy profiles.role references and imports throughout Next.js components
- [x] T032 Update technical RBAC guides and deployment steps in [Chez yema.md](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/docs/Chez%20yema.md)
- [x] T033 Run all validation scenarios in [quickstart.md](file:///Users/yahiaelmarbouh/yahyaWork/MARVIA/apps/chez-yemma/specs/001-additive-rbac/quickstart.md)

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies - can start immediately.
- **Foundational (Phase 2)**: Depends on Setup completion - BLOCKS all user stories.
- **User Stories (Phase 3+)**: All depend on Foundational phase completion.
  - P1 user stories (US1, US7, US2, US3) are high priority and should be completed first.
  - US7 depends on trigger/hook structures implemented in US1.
  - US3 (approval) logically follows US2 (apply).
  - P2 user stories (US4, US5) can proceed in parallel or after P1 is complete.
  - P3 user story (US6) depends on suspension (US5) structures.
- **Polish (Phase 10)**: Depends on all user stories being complete.

```mermaid
graph TD
    Phase1[Phase 1: Setup] --> Phase2[Phase 2: Foundational]
    Phase2 --> US1[Phase 3: US1 Auto-Grant Client]
    US1 --> US7[Phase 4: US7 Middleware]
    Phase2 --> US2[Phase 5: US2 Apply Role]
    US2 --> US3[Phase 6: US3 Admin Approve]
    US3 --> US4[Phase 7: US4 Admin Reject]
    US3 --> US5[Phase 8: US5 Admin Suspend]
    US5 --> US6[Phase 9: US6 Admin Reactivate]
    US7 --> Polish[Phase 10: Polish]
    US4 --> Polish
    US6 --> Polish
```

### Parallel Opportunities

- **Setup Tasks**: `T004` (admin.ts) can be created in parallel with database migrations `T001`-`T003`.
- **Foundational Tasks**: `T007` (Zod schemas) can be written in parallel with database/query/service functions `T005`-`T006`.
- **UI Components**: `T018` (verification-table) and `T025` (user-roles-table) are pure UI components and can be developed independently of backend integration.
- **Independent Stories**: Once the database schemas and queries (Phase 2) are complete, `US2` (client apply API) and `US3`/`US4` (admin actions backend logic) can be worked on in parallel.

---

## Parallel Example: User Story 3

```bash
# Launch verification UI table development:
Task: "Create pending applications table component in verification-table.tsx"

# Simultaneously implement approval service integration:
Task: "Create verification approval server action in actions.ts"
```

---

## Implementation Strategy

### MVP First (User Stories 1 & 7 Only)

1. Complete Phase 1: Setup.
2. Complete Phase 2: Foundational (ensures routing and DB query structures are ready).
3. Complete Phase 3: User Story 1 (database trigger automatically assigns client role).
4. Complete Phase 4: User Story 7 (middleware intercepts routes and validates roles from JWT).
5. **STOP and VALIDATE**: Register a new client, verify they are granted client role, and check that middleware allows client route access while blocking cuisto/driver/admin routes.

### Incremental Delivery

1. Setup + Foundational + US1 + US7 -> Gateway & Base Client MVP
2. Add US2 (Apply endpoint) -> Users can apply for cuisto/driver roles
3. Add US3 (Admin Approve page) -> Admins can activate pending roles
4. Add US4 (Admin Reject action) -> Admins can deny applications with feedback
5. Add US5 & US6 (Admin Suspend & Reactivate) -> Full lifecycle moderation control
6. Polish & Clean -> Deprecate legacy profile roles
