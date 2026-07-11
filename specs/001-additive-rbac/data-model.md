# Data Model: Additive RBAC

**Feature**: `001-additive-rbac` | **Date**: 2026-07-08

---

## Enums

### `app_role`

Platform roles. Defined as a PostgreSQL enum.

| Value    | Description |
|----------|-------------|
| `client` | Base consumer role — auto-assigned on signup |
| `cuisto` | Chef/cook — can manage menus, receive orders |
| `driver` | Delivery driver — can receive delivery assignments |
| `admin`  | Platform administrator — manages users, approvals |

### `app_role_status`

Lifecycle status of a role assignment. Defined as a PostgreSQL enum.

| Value       | Description |
|-------------|-------------|
| `pending`   | Application submitted, awaiting admin review |
| `active`    | Approved and operational |
| `suspended` | Temporarily revoked by admin |
| `rejected`  | Denied by admin (user may reapply with new documents) |

---

## Tables

### `user_roles`

One row per (user, role) combination. A user can hold multiple rows simultaneously.

| Column            | Type                | Nullable | Default     | Description |
|-------------------|---------------------|----------|-------------|-------------|
| `id`              | `bigint` (identity) | NOT NULL | auto        | Primary key |
| `user_id`         | `uuid`              | NOT NULL | —           | FK → `auth.users(id)` ON DELETE CASCADE |
| `role`            | `app_role`          | NOT NULL | —           | The role being assigned |
| `status`          | `app_role_status`   | NOT NULL | `'pending'` | Current lifecycle status |
| `documents`       | `jsonb`             | NULL     | —           | Uploaded docs for cuisto/driver applications |
| `applied_at`      | `timestamptz`       | NOT NULL | `now()`     | When the application was submitted |
| `reviewed_at`     | `timestamptz`       | NULL     | —           | When the role was last reviewed |
| `reviewed_by`     | `uuid`              | NULL     | —           | FK → `auth.users(id)` — admin who reviewed |
| `rejection_reason`| `text`              | NULL     | —           | Reason for rejection (if rejected) |

**Constraints**:
- `PRIMARY KEY (id)`
- `UNIQUE (user_id, role)` — prevents duplicate role assignments
- `FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE`
- `FOREIGN KEY (reviewed_by) REFERENCES auth.users(id)` — nullable, no cascade

**Indexes**:
- Unique index on `(user_id, role)` — implicit from unique constraint
- Index on `(status)` filtered to `'pending'` — for the admin verification desk query
- Index on `(user_id)` — for user profile/role lookups

---

### `role_audit_log`

Immutable, append-only record of every role status transition.

| Column        | Type                | Nullable | Default | Description |
|---------------|---------------------|----------|---------|-------------|
| `id`          | `bigint` (identity) | NOT NULL | auto    | Primary key |
| `user_role_id`| `bigint`            | NOT NULL | —       | FK → `user_roles(id)` ON DELETE CASCADE |
| `user_id`     | `uuid`              | NOT NULL | —       | Denormalized for query convenience |
| `role`        | `app_role`          | NOT NULL | —       | Denormalized for query convenience |
| `old_status`  | `app_role_status`   | NULL     | —       | Previous status (NULL for initial creation) |
| `new_status`  | `app_role_status`   | NOT NULL | —       | New status after transition |
| `changed_by`  | `uuid`              | NULL     | —       | Admin or system actor who triggered the change |
| `reason`      | `text`              | NULL     | —       | Rejection/suspension reason |
| `changed_at`  | `timestamptz`       | NOT NULL | `now()` | When the transition occurred |

**Constraints**:
- `PRIMARY KEY (id)`
- `FOREIGN KEY (user_role_id) REFERENCES user_roles(id) ON DELETE CASCADE`
- No UPDATE or DELETE policies — append-only by design

**Indexes**:
- Index on `(user_id)` — for per-user audit history
- Index on `(user_role_id)` — for per-role-row audit history
- Index on `(changed_at)` — for chronological queries

---

## State Transitions

```mermaid
stateDiagram-v2
    [*] --> active : Signup trigger (client role only)
    [*] --> pending : User applies (cuisto/driver)
    pending --> active : Admin approves
    pending --> rejected : Admin rejects
    rejected --> pending : User reapplies with new documents
    active --> suspended : Admin suspends
    suspended --> active : Admin reactivates
```

### Transition Rules

| From        | To          | Actor  | Conditions |
|-------------|-------------|--------|------------|
| *(new)*     | `active`    | System | Signup trigger — client role only |
| *(new)*     | `pending`   | User   | Apply endpoint — cuisto/driver only |
| `pending`   | `active`    | Admin  | Approve action |
| `pending`   | `rejected`  | Admin  | Reject action — reason required |
| `rejected`  | `pending`   | User   | Reapply with new documents |
| `active`    | `suspended` | Admin  | Suspend action — client role excluded |
| `suspended` | `active`    | Admin  | Reactivate action |

### Forbidden Transitions
- `active` → `pending` (no self-demotion)
- `active` → `rejected` (must suspend first, or reject only applies to pending)
- `suspended` → `rejected` (suspension is not rejection)
- Any transition on the `client` role except the initial `active` assignment
- `suspended` → `pending` (must reactivate, not reapply)

---

## Relationship to Existing Schema

### `profiles` table (existing)

The existing `profiles.role` column (type `role` enum with values `client`, `chef`, `driver`, `admin`) is **superseded** by the `user_roles` table. During this feature:

- `profiles.role` is **not modified or removed** — it remains for backward compatibility.
- All new RBAC logic reads from `user_roles`, not `profiles.role`.
- A follow-up migration will deprecate and drop `profiles.role` after all consumers are migrated.

### `auth.users` table (Supabase-managed)

- `user_roles.user_id` references `auth.users(id)`.
- The signup trigger fires `AFTER INSERT ON auth.users` to create the `client` role row.
- The custom access token hook reads `user_roles` to populate the JWT `roles` claim.

---

## RLS Policies

### `user_roles`

| Policy | Operation | Role | Rule |
|--------|-----------|------|------|
| Users can view own roles | SELECT | `authenticated` | `auth.uid() = user_id` |
| Auth admin can read all | SELECT | `supabase_auth_admin` | `true` (for JWT hook) |
| *No client-side write policies* | INSERT/UPDATE/DELETE | — | All writes via service-role client |

### `role_audit_log`

| Policy | Operation | Role | Rule |
|--------|-----------|------|------|
| Users can view own audit log | SELECT | `authenticated` | `auth.uid() = user_id` |
| *No write policies for any role* | INSERT/UPDATE/DELETE | — | Inserts via service-role client only; no updates or deletes ever |
