# Quickstart Validation Guide: Additive RBAC

**Feature**: `001-additive-rbac` | **Date**: 2026-07-08

---

## Prerequisites

1. **Supabase project** running locally or in staging (`supabase start` or cloud dashboard)
2. **Database migrations** applied (002 and 003 — see [data-model.md](./data-model.md))
3. **Custom access token hook** enabled in Supabase Dashboard → Authentication → Hooks → "Customize Access Token (JWT) Claims" → select `custom_access_token_hook`
4. **Environment variables** set in `.env.local`:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `POSTGRES_URL`
5. **Dev server** running: `npm run dev`

---

## Scenario 1: Auto-Grant Client Role on Signup

**Goal**: Verify the signup trigger creates a `user_roles` row and the JWT contains `["client"]`.

1. **Create a new user** via Supabase Dashboard → Authentication → Users → Add User (or via the signup API).
2. **Check the database**:
   ```sql
   SELECT * FROM user_roles WHERE user_id = '<new-user-id>';
   ```
   Expected: 1 row with `role = 'client'`, `status = 'active'`, `reviewed_at IS NOT NULL`.
3. **Sign in as the new user** and inspect the JWT:
   ```bash
   # Decode the access token payload (base64)
   echo '<access_token>' | cut -d. -f2 | base64 -d 2>/dev/null | jq '.roles'
   ```
   Expected: `["client"]`

---

## Scenario 2: Apply for Cuisto Role

**Goal**: Verify the apply endpoint creates a pending role row.

1. **Sign in** as the test user from Scenario 1.
2. **Call the apply endpoint**:
   ```bash
   curl -X POST http://localhost:3000/api/auth/apply \
     -H "Authorization: Bearer <access_token>" \
     -H "Content-Type: application/json" \
     -d '{"role": "cuisto", "documents": {"identity_url": "https://example.com/id.jpg"}}'
   ```
   Expected: `201 Created` with `status = 'pending'`.
3. **Verify the JWT still shows only client**:
   ```bash
   echo '<access_token>' | cut -d. -f2 | base64 -d 2>/dev/null | jq '.roles'
   ```
   Expected: `["client"]` (cuisto is pending, not active).
4. **Verify duplicate application is blocked**:
   ```bash
   # Same curl command again
   ```
   Expected: `409 Conflict`.

---

## Scenario 3: Admin Approves Application

**Goal**: Verify approval transitions the role to active and updates the JWT.

1. **Seed an admin user** (if not done):
   ```sql
   INSERT INTO user_roles (user_id, role, status, reviewed_at)
   VALUES ('<admin-user-id>', 'admin', 'active', now());
   ```
2. **Log in** to the admin portal at `/admin/login` with the admin's email/password.
3. **Navigate to** `/admin/verification`. Expected: the pending cuisto application appears.
4. **Click Approve**. Expected: the application disappears from the pending list.
5. **Verify the database**:
   ```sql
   SELECT status, reviewed_by, reviewed_at FROM user_roles
   WHERE user_id = '<applicant-id>' AND role = 'cuisto';
   ```
   Expected: `status = 'active'`, `reviewed_by = <admin-id>`, `reviewed_at IS NOT NULL`.
6. **Verify the audit log**:
   ```sql
   SELECT * FROM role_audit_log WHERE user_id = '<applicant-id>' AND role = 'cuisto';
   ```
   Expected: row with `old_status = 'pending'`, `new_status = 'active'`.
7. **Refresh the applicant's token** and verify:
   ```bash
   echo '<new_access_token>' | cut -d. -f2 | base64 -d 2>/dev/null | jq '.roles'
   ```
   Expected: `["client", "cuisto"]`.

---

## Scenario 4: Middleware Blocks Unauthorized Access

**Goal**: Verify the proxy gateway enforces role requirements.

1. **As a client-only user** (no cuisto role), call a cuisto endpoint:
   ```bash
   curl -X GET http://localhost:3000/api/cuisto/test \
     -H "Authorization: Bearer <client-only-token>"
   ```
   Expected: `401 Unauthorized`.
2. **As a client+cuisto user**, call the same endpoint:
   ```bash
   curl -X GET http://localhost:3000/api/cuisto/test \
     -H "Authorization: Bearer <client-cuisto-token>"
   ```
   Expected: `404 Not Found` (route doesn't exist yet, but the request **passes** the middleware — not 401).
3. **Without any token**, call an API endpoint:
   ```bash
   curl -X GET http://localhost:3000/api/client/test
   ```
   Expected: `401 Unauthorized`.

---

## Scenario 5: Suspend and Reactivate a Role

**Goal**: Verify role isolation — suspending cuisto doesn't affect client access.

1. **As admin**, navigate to `/admin/users`, find the test user, and **suspend** their cuisto role.
2. **Verify the database**:
   ```sql
   SELECT role, status FROM user_roles WHERE user_id = '<test-user-id>';
   ```
   Expected: `client = active`, `cuisto = suspended`.
3. **Refresh the user's token** and verify roles:
   Expected: `["client"]` (cuisto removed from JWT).
4. **As admin**, **reactivate** the cuisto role from `/admin/users`.
5. **Refresh the user's token** and verify roles:
   Expected: `["client", "cuisto"]`.
6. **Verify the audit log** has two new entries:
   ```sql
   SELECT old_status, new_status FROM role_audit_log
   WHERE user_id = '<test-user-id>' AND role = 'cuisto'
   ORDER BY changed_at DESC LIMIT 2;
   ```
   Expected: `suspended → active`, `active → suspended`.
