# UI Contracts: Centralize Admin Theme & Styling with shadcn/ui

**Feature**: `002-admin-shadcn-ui-styling` | **Date**: 2026-07-09

The existing API contracts and Server Actions remain fully intact. The only interface contracts updated are the React component prop contracts to follow shadcn/ui and Radix UI specifications.

---

## 1. Preserved Server Action Contracts

The UI components invoke the following Server Actions which must not have their functional signatures or return states modified:

### User Roles Actions
- `suspendRoleAction(formData: FormData): Promise<{ error?: string } | void>`
- `reactivateRoleAction(formData: FormData): Promise<{ error?: string } | void>`

### Verification Desk Actions
- `approveApplicationAction(formData: FormData): Promise<{ error?: string } | void>`
- `rejectApplicationAction(formData: FormData): Promise<{ error?: string } | void>`

---

## 2. UI Component Props Contracts

### `UserRolesTable` (`components/user-roles-table.tsx`)
```typescript
interface UserRole {
  id: number;
  userId: string;
  role: string;
  status: string;
}

interface UserWithRoles {
  profile: {
    id: string;
    fullName: string | null;
    avatarUrl: string | null;
    phone: string | null;
    city: string | null;
  };
  roles: UserRole[];
}

interface UserRolesTableProps {
  initialUsers: UserWithRoles[];
}
```

### `VerificationTable` (`components/verification-table.tsx`)
```typescript
interface PendingApplication {
  id: number;
  userId: string;
  role: string;
  status: string;
  documents: any;
  appliedAt: Date | string;
  profile: {
    fullName: string | null;
    avatarUrl: string | null;
  } | null;
}

interface VerificationTableProps {
  initialApplications: PendingApplication[];
}
```
