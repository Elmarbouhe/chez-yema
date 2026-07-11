# Admin Contracts: Verification & User Management

## Admin Verification Desk

### Page: `/admin/verification`

**Purpose**: List all pending role applications for admin review.

**Data Source**: Server Component fetches all `user_roles` rows where `status = 'pending'`, joined with `profiles` for user display info.

**Actions** (Server Actions via service-role Supabase client):

#### Approve Role Application
- **Input**: `{ userRoleId: bigint }`
- **Effect**: 
  - Sets `user_roles.status = 'active'`, `reviewed_at = now()`, `reviewed_by = admin.id`
  - Inserts a `role_audit_log` row: `old_status = 'pending'`, `new_status = 'active'`, `changed_by = admin.id`
- **Result**: Row removed from pending list

#### Reject Role Application
- **Input**: `{ userRoleId: bigint, reason: string }` — reason is mandatory
- **Effect**:
  - Sets `user_roles.status = 'rejected'`, `reviewed_at = now()`, `reviewed_by = admin.id`, `rejection_reason = reason`
  - Inserts a `role_audit_log` row: `old_status = 'pending'`, `new_status = 'rejected'`, `changed_by = admin.id`, `reason = reason`
- **Result**: Row removed from pending list

---

## Admin User Management

### Page: `/admin/users`

**Purpose**: List all users with their complete role/status matrix. Allows suspending or reactivating individual roles.

**Data Source**: Server Component fetches all `profiles` joined with all `user_roles` rows per user.

**Actions** (Server Actions via service-role Supabase client):

#### Suspend Role
- **Input**: `{ userRoleId: bigint }`
- **Validation**: Role must be `active`. Cannot suspend the `client` role.
- **Effect**:
  - Sets `user_roles.status = 'suspended'`
  - Inserts a `role_audit_log` row: `old_status = 'active'`, `new_status = 'suspended'`, `changed_by = admin.id`
- **Result**: Role status changes in UI

#### Reactivate Role
- **Input**: `{ userRoleId: bigint }`
- **Validation**: Role must be `suspended`.
- **Effect**:
  - Sets `user_roles.status = 'active'`
  - Inserts a `role_audit_log` row: `old_status = 'suspended'`, `new_status = 'active'`, `changed_by = admin.id`
- **Result**: Role status changes in UI
