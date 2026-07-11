import 'server-only';
import { and, eq } from 'drizzle-orm';
import { db } from './index';
import { profiles, userRoles, type Profile, type Role, type UserRole, type AppRole } from './schema';

/**
 * Fetch a user's profile by their Supabase Auth UUID.
 * Used by Server Components and Server Actions to enrich the authenticated user.
 */
export async function getProfileById(id: string): Promise<Profile | null> {
  const result = await db
    .select()
    .from(profiles)
    .where(eq(profiles.id, id))
    .limit(1);

  return result[0] ?? null;
}

/**
 * Fetch only the role for a given user ID (legacy column).
 * @deprecated Use getUserActiveRoles instead to check user role assignments.
 */
export async function getUserRole(id: string): Promise<Role | null> {
  const result = await db
    .select({ role: profiles.role })
    .from(profiles)
    .where(eq(profiles.id, id))
    .limit(1);

  return result[0]?.role ?? null;
}

/**
 * Fetch list of active app roles for a user.
 */
export async function getUserActiveRoles(userId: string): Promise<AppRole[]> {
  const result = await db
    .select({ role: userRoles.role })
    .from(userRoles)
    .where(
      and(
        eq(userRoles.userId, userId),
        eq(userRoles.status, 'active')
      )
    );

  return result.map((r) => r.role);
}

/**
 * Fetch all role rows for a user (status matrix).
 */
export async function getUserRolesMatrix(userId: string): Promise<UserRole[]> {
  return db
    .select()
    .from(userRoles)
    .where(eq(userRoles.userId, userId));
}

/**
 * Fetch all pending role applications with applicant profiles.
 */
export async function getPendingApplications() {
  const result = await db
    .select({
      userRole: userRoles,
      profile: profiles,
    })
    .from(userRoles)
    .leftJoin(profiles, eq(userRoles.userId, profiles.id))
    .where(eq(userRoles.status, 'pending'));

  return result.map((r) => ({
    ...r.userRole,
    profile: r.profile,
  }));
}

/**
 * Fetch all profiles along with their complete roles matrix.
 */
export async function getAllUsersWithRoles() {
  const result = await db
    .select({
      profile: profiles,
      userRole: userRoles,
    })
    .from(profiles)
    .leftJoin(userRoles, eq(profiles.id, userRoles.userId));

  const userMap = new Map<string, { profile: Profile; roles: UserRole[] }>();

  for (const row of result) {
    const profileId = row.profile.id;
    if (!userMap.has(profileId)) {
      userMap.set(profileId, { profile: row.profile, roles: [] });
    }
    if (row.userRole) {
      userMap.get(profileId)!.roles.push(row.userRole);
    }
  }

  return Array.from(userMap.values());
}
