import { getAllUsersWithRoles } from '@/lib/db/queries';
import { UserRolesTable } from '@/components/user-roles-table';

export const revalidate = 0; // Force dynamic rendering on admin pages

/**
 * Admin User Roles Management Page.
 * Displays the matrix of users and their respective roles/status.
 */
export default async function AdminUsersPage() {
  const usersWithRoles = await getAllUsersWithRoles();

  return (
    <div className="max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground lg:text-3xl">User Roles Management</h1>
        <p className="text-sm text-muted-foreground mt-1.5">
          Monitor all user accounts, view active/pending roles, and suspend or reactivate individual roles.
        </p>
      </div>

      <UserRolesTable initialUsers={usersWithRoles} />
    </div>
  );
}
