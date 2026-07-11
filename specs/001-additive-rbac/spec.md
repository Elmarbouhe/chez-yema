# Feature Specification: Additive RBAC

**Feature Branch**: `feat/001-additive-rbac`

**Created**: 2026-07-08

**Status**: Draft

**Input**: User description: "Implement additive RBAC using a user_roles join table (user_id, role, status) with a unique constraint on (user_id, role), so a user can hold multiple roles simultaneously, each independently pending/active/suspended/rejected. Grant the client role automatically and active on signup via a Postgres trigger. Sync active roles into the JWT as a roles array claim using a Supabase custom access token hook. A single middleware gateway (proxy.ts) reads that claim to enforce role requirements for /admin/*, /api/client/*, /api/cuisto/*, and /api/driver/*, so no individual route handler performs its own auth check. Build an admin verification desk to approve/reject pending role applications and to suspend/reactivate a specific role without affecting a user's other roles."

## Clarifications

### Session 2026-07-08

- Q: Can a user whose role application was rejected reapply, or is rejection final? → A: Allow re-application — if status is `rejected`, the user can resubmit with new documents, resetting status to `pending`.
- Q: Should role status changes be tracked historically, or is only the latest state sufficient? → A: Append-only audit log — record each status change (old status → new status, who, when, reason) in a separate `role_audit_log` table.
- Q: How do admins authenticate to the admin portal? → A: Same Supabase Auth flow (email/password) as all other users; the middleware checks the JWT for the `admin` role. No separate auth system.

## User Scenarios & Testing *(mandatory)*

### User Story 1 — New User Gets Client Role Automatically (Priority: P1)

A person downloads the mobile app, signs up with their email and password, and is immediately recognized as a "client" without any manual approval. They can browse menus, place orders, and use all client-facing features from the moment their account is created.

**Why this priority**: Without automatic client role assignment, every new signup would be blocked behind manual admin approval — the platform would have zero usable clients on day one.

**Independent Test**: Create a new user account via the signup flow and verify that the user's JWT contains `"roles": ["client"]` without any admin intervention. The user can then call any `/api/client/*` endpoint and receive a `200` response.

**Acceptance Scenarios**:

1. **Given** a visitor is on the signup screen, **When** they complete registration with a valid email and password, **Then** a `user_roles` row with `role = 'client'` and `status = 'active'` is created for their account, and their JWT `roles` claim contains `["client"]`.
2. **Given** a newly registered user, **When** they attempt to access a client-only endpoint, **Then** the request succeeds with a `200` status.
3. **Given** a newly registered user, **When** they attempt to access a cuisto-only or driver-only endpoint, **Then** the request is rejected with a `401` status.

---

### User Story 2 — User Applies for an Additional Role (Priority: P1)

An existing client wants to also become a cuisto (chef). They open the application screen in the mobile app, select the "Cuisto" role, upload required identity/certification documents, and submit. Their application appears as "pending" in their account. They keep full client access while waiting for review.

**Why this priority**: Role application is the primary growth mechanism for the platform — without it, no one can become a cuisto or driver.

**Independent Test**: As a logged-in client, submit a cuisto application with sample documents. Verify the user_roles table contains a new row with `role = 'cuisto'` and `status = 'pending'`. Verify the user's JWT still contains only `["client"]` (no cuisto yet). Verify the user can still use client endpoints normally.

**Acceptance Scenarios**:

1. **Given** a user with `role = 'client' / status = 'active'`, **When** they submit an application for the `cuisto` role with required documents, **Then** a new `user_roles` row is created with `role = 'cuisto'`, `status = 'pending'`, and the uploaded documents stored in the `documents` field.
2. **Given** a user has a pending cuisto application, **When** they check their account status, **Then** they see their cuisto role listed as "Pending Approval".
3. **Given** a user has a pending cuisto application, **When** they try to access `/api/cuisto/*` endpoints, **Then** they receive a `401` because "cuisto" is not yet in their JWT `roles` array.
4. **Given** a user already has an active cuisto role, **When** they try to apply for cuisto again, **Then** the system rejects the duplicate application.
5. **Given** a user whose cuisto application was previously rejected, **When** they resubmit a new application with updated documents, **Then** the existing `user_roles` row is updated to `status = 'pending'` with the new documents, `rejection_reason` is cleared, and `reviewed_at` / `reviewed_by` are reset.

---

### User Story 3 — Admin Approves a Pending Role Application (Priority: P1)

An admin opens the verification desk in the web portal, sees a list of pending role applications, reviews the submitted documents for a cuisto applicant, and clicks "Approve." The applicant's role status transitions to "active," and the next time their JWT refreshes, it includes the new role.

**Why this priority**: Without admin approval, the pipeline from "applied" to "active" is broken — users who apply would stay pending forever.

**Independent Test**: Log into the admin portal, navigate to the verification desk, approve a pending cuisto application. Verify the `user_roles` row now has `status = 'active'` and `reviewed_by` / `reviewed_at` are populated. Verify the applicant's JWT now includes `"cuisto"` in their `roles` array.

**Acceptance Scenarios**:

1. **Given** a user has a pending cuisto application, **When** an admin approves it from the verification desk, **Then** the `user_roles` row updates to `status = 'active'`, `reviewed_at` is set to the current timestamp, and `reviewed_by` is set to the admin's user ID.
2. **Given** an approved cuisto application, **When** the user's JWT is refreshed, **Then** the `roles` claim contains `["client", "cuisto"]`.
3. **Given** an approved cuisto application, **When** the user accesses `/api/cuisto/*` endpoints, **Then** the request succeeds with a `200` status.

---

### User Story 4 — Admin Rejects a Pending Role Application (Priority: P2)

An admin reviews a driver application, finds the documents insufficient, and clicks "Reject" with a written reason. The applicant sees their driver role as "rejected" with the admin's reason, and they do not gain driver access.

**Why this priority**: Rejection is the counterpart to approval and is needed for a complete verification workflow, but it blocks fewer users than missing approvals.

**Independent Test**: Reject a pending driver application with a reason. Verify the `user_roles` row has `status = 'rejected'`, the `rejection_reason` field is populated, and the user's JWT still does not include `"driver"`.

**Acceptance Scenarios**:

1. **Given** a user has a pending driver application, **When** an admin rejects it with a reason, **Then** the `user_roles` row updates to `status = 'rejected'`, `rejection_reason` contains the admin's text, `reviewed_at` and `reviewed_by` are populated.
2. **Given** a rejected driver application, **When** the user checks their account status, **Then** they see the rejection reason for the driver role.
3. **Given** a rejected driver application, **When** the user accesses `/api/driver/*` endpoints, **Then** the request is rejected with `401`.

---

### User Story 5 — Admin Suspends a Specific Role (Priority: P2)

An admin needs to temporarily remove a user's cuisto privileges (e.g., food safety violation) without affecting their client access. From the user management page, the admin selects the user, finds their "cuisto" role row, and clicks "Suspend." The user loses cuisto access on their next JWT refresh but retains full client functionality.

**Why this priority**: Suspension is essential for platform safety and moderation, but is a less frequent operation than initial approvals.

**Independent Test**: Suspend an active cuisto role for a user who also has an active client role. Verify the cuisto `user_roles` row status is `"suspended"`, the client row is still `"active"`, and the JWT `roles` now contains only `["client"]`.

**Acceptance Scenarios**:

1. **Given** a user with `roles = ['client', 'cuisto']`, **When** an admin suspends their cuisto role, **Then** only the cuisto `user_roles` row changes to `status = 'suspended'`; the client row remains `status = 'active'`.
2. **Given** a suspended cuisto role, **When** the user's JWT is refreshed, **Then** `roles` contains only `["client"]`.
3. **Given** a suspended cuisto role, **When** the user accesses `/api/cuisto/*` endpoints, **Then** they receive `401`.
4. **Given** a suspended cuisto role, **When** the user accesses `/api/client/*` endpoints, **Then** the request succeeds normally.

---

### User Story 6 — Admin Reactivates a Suspended Role (Priority: P3)

After a cuisto resolves a compliance issue, an admin reactivates their suspended cuisto role from the user management page. The user regains cuisto access on their next JWT refresh.

**Why this priority**: Reactivation completes the suspend/reactivate lifecycle but is the least frequent admin action.

**Independent Test**: Reactivate a suspended cuisto role. Verify the `user_roles` row returns to `status = 'active'` and the JWT `roles` once again contains `["client", "cuisto"]`.

**Acceptance Scenarios**:

1. **Given** a user with a suspended cuisto role, **When** an admin reactivates it, **Then** the cuisto `user_roles` row updates to `status = 'active'`.
2. **Given** a reactivated cuisto role, **When** the user's JWT is refreshed, **Then** `roles` contains `["client", "cuisto"]`.

---

### User Story 7 — Middleware Blocks Unauthorized Access (Priority: P1)

A user with only `roles = ["client"]` attempts to call a `/api/cuisto/*` endpoint. The middleware gateway reads the JWT, sees that "cuisto" is not in the roles array, and returns `401` without the request ever reaching the route handler.

**Why this priority**: This is the security backbone — if the gateway does not work, all role-gated endpoints are unprotected.

**Independent Test**: Call a cuisto endpoint with a client-only token. Verify a `401` response from the middleware before any business logic executes.

**Acceptance Scenarios**:

1. **Given** a user with `roles = ["client"]`, **When** they call `/api/cuisto/orders`, **Then** the middleware returns `401 Unauthorized`.
2. **Given** a user with `roles = ["client", "cuisto"]`, **When** they call `/api/cuisto/orders`, **Then** the middleware allows the request through and the route handler processes it.
3. **Given** an unauthenticated request (no token), **When** it hits any `/api/*` or `/admin/*` route, **Then** the middleware returns `401`.
4. **Given** a user with `roles = ["client"]`, **When** they access `/admin/dashboard`, **Then** the middleware redirects to the admin login page.

---

### Edge Cases

- What happens when a user applies for a role they already hold in `active` status? → The unique constraint on `(user_id, role)` prevents a duplicate row; the system returns an appropriate error message.
- What happens when a user applies for a role they previously had `rejected`? → The system allows re-application: the existing row is updated to `status = 'pending'` with new documents, `rejection_reason` is cleared, and `reviewed_at` / `reviewed_by` are reset. This is the only status from which a user can self-service reapply.
- What happens when an admin tries to suspend the `client` role? → The client role is the base role and cannot be suspended or removed; the system prevents this action.
- What happens if the JWT custom claims hook fails or is not configured? → The JWT will contain an empty `roles` array, effectively locking the user out of all role-gated endpoints. This is a fail-secure behavior.
- How does the system handle a token issued before a role change? → The user retains their old permissions until the JWT expires and is refreshed. Role changes take effect on the next token refresh cycle.
- What happens if a user has no `user_roles` rows at all (data corruption)? → The custom access token hook returns `"roles": []`, the middleware blocks all role-gated endpoints, and the user sees a generic error prompting them to contact support.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST store role assignments in a dedicated `user_roles` table with one row per (user, role) combination, enforced by a unique constraint.
- **FR-002**: System MUST support exactly four roles: `client`, `cuisto`, `driver`, and `admin`.
- **FR-003**: System MUST support exactly four role statuses: `pending`, `active`, `suspended`, and `rejected`.
- **FR-004**: System MUST automatically assign the `client` role with `active` status to every new user upon registration, requiring no admin intervention.
- **FR-005**: System MUST allow a user to hold multiple roles simultaneously, each with its own independent status (e.g., `client = active`, `cuisto = pending`, `driver = suspended`).
- **FR-006**: System MUST provide a role application endpoint that allows an authenticated client to apply for the `cuisto` or `driver` role by submitting documents, creating a `pending` role row.
- **FR-007**: System MUST prevent duplicate role applications — a user cannot apply for a role they already hold in `active`, `pending`, or `suspended` status. However, if the role's status is `rejected`, the user MAY reapply, which resets the row to `pending` with new documents and clears the previous rejection metadata.
- **FR-008**: System MUST provide a "my profile" endpoint that returns the authenticated user's profile and all their role rows, including status, so mobile apps can display pending/suspended states.
- **FR-009**: System MUST inject all `active` roles into the user's JWT as an array claim named `roles`, updated via a custom access token hook on every token issuance/refresh.
- **FR-010**: System MUST provide an admin verification desk page listing all pending role applications with the ability to approve or reject each one.
- **FR-011**: When approving a role application, the system MUST update the role's status to `active`, record the reviewing admin's ID and the review timestamp.
- **FR-012**: When rejecting a role application, the system MUST update the role's status to `rejected`, record the admin's ID, review timestamp, and a mandatory rejection reason.
- **FR-013**: System MUST provide an admin user management page showing all users with their complete role/status matrix, with the ability to suspend or reactivate any individual role row.
- **FR-014**: System MUST enforce role-based access through a single middleware gateway that reads the JWT `roles` claim — individual route handlers MUST NOT perform their own authorization checks.
- **FR-015**: The middleware gateway MUST block requests to `/api/client/*` unless the JWT contains the `client` role, to `/api/cuisto/*` unless it contains `cuisto`, to `/api/driver/*` unless it contains `driver`, and to `/admin/*` (except `/admin/login`) unless it contains `admin`.
- **FR-016**: System MUST protect the `client` role from suspension or removal — it is a permanent base role assigned at registration.
- **FR-017**: System MUST allow role modifications (approve, reject, suspend, reactivate) to target a single specific role row without affecting the user's other role rows.
- **FR-018**: All role write operations (approve, reject, suspend, reactivate, create pending application) MUST be performed through server-side service-role code, never via direct client-side database mutations.
- **FR-019**: When a user reapplies for a previously rejected role, the system MUST update the existing `user_roles` row (not insert a new one) — setting `status` to `pending`, replacing `documents` with the new submission, and clearing `rejection_reason`, `reviewed_at`, and `reviewed_by`.
- **FR-020**: System MUST maintain an append-only audit log that records every role status change, including the previous status, new status, the user who triggered the change (admin or system), the timestamp, and any associated reason (e.g., rejection reason, suspension reason). This log MUST NOT be editable or deletable by any user, including admins.
- **FR-021**: Admin users MUST authenticate to the admin portal using the same Supabase Auth email/password flow as all other users. The middleware verifies the JWT contains the `admin` role — no separate authentication mechanism or credential store is used for admin access.

### Key Entities

- **User Role**: Represents the assignment of a specific role to a specific user. Key attributes: the user it belongs to, the role type, the current status, any uploaded application documents, when the application was submitted, when it was reviewed, who reviewed it, and any rejection reason. A user can have multiple role assignments, but only one per role type.
- **Role Type**: One of four platform roles (client, cuisto, driver, admin) representing the user's capabilities within the system.
- **Role Status**: The lifecycle state of a role assignment — pending (awaiting review), active (fully operational), suspended (temporarily revoked), or rejected (denied with reason).
- **Role Audit Log**: An immutable, append-only record of every status transition for a role assignment. Key attributes: the role assignment it refers to, the previous status, the new status, the actor who triggered the change (admin user or system), the timestamp, and any reason text. Used for accountability, dispute resolution, and compliance review.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% of new user signups automatically receive client-level access within 1 second of account creation, with zero manual steps required.
- **SC-002**: A user with multiple roles (e.g., client + cuisto) who has one role suspended retains uninterrupted access to all endpoints associated with their remaining active roles — zero cross-role side effects.
- **SC-003**: An admin can review, approve, or reject a pending role application in under 30 seconds from the verification desk.
- **SC-004**: Unauthorized requests to role-gated endpoints are blocked at the gateway layer with a response time overhead of less than 50 milliseconds per request — no request reaches business logic without valid role authorization.
- **SC-005**: The system correctly enforces role isolation: suspending, rejecting, or reactivating one role for a user has zero impact on the status or access of their other roles, verified across all role and status combinations.
- **SC-006**: The admin verification desk displays all pending applications with zero omissions and within 2 seconds of page load.
- **SC-007**: Role changes (approval, rejection, suspension, reactivation) are reflected in the user's access permissions upon their next session token refresh — no stale permissions persist beyond one token lifecycle.
- **SC-008**: Every role status change is recorded in an immutable audit log with the actor, timestamp, old status, new status, and reason — enabling full reconstruction of any role's history for accountability and dispute resolution.

## Assumptions

- Users have an existing Supabase Auth account before interacting with the RBAC system. Registration and email verification are handled by Supabase Auth's built-in flows and are out of scope for this feature.
- The Supabase "Customize Access Token (JWT) Claims" hook will be manually configured in each environment's dashboard (local, staging, production) as a one-time setup step — this cannot be automated via SQL migration.
- The `admin` role is manually assigned via direct database operations or a super-admin seed script — there is no self-service admin application flow. Admin users authenticate through the same Supabase Auth email/password flow as all other users; the only difference is that their JWT contains the `admin` role.
- Mobile apps will refresh the user's session token after receiving a notification that their role application has been reviewed, so the updated `roles` claim takes effect promptly.
- Document uploads (identity, certifications) are stored as references (URLs or storage keys) in the `documents` JSONB field. The actual file upload mechanism (e.g., Supabase Storage) is outside the scope of this feature; only the metadata reference is stored in the role row.
- The platform currently has no notification system for role status changes. Users discover status changes by polling the `/api/auth/me` endpoint or by manually refreshing the app.
