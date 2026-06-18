import 'server-only';
import { eq } from 'drizzle-orm';
import { db } from './index';
import { profiles, type Profile, type Role } from './schema';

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
 * Fetch only the role for a given user ID.
 * Lightweight check used by the proxy / route guards.
 */
export async function getUserRole(id: string): Promise<Role | null> {
  const result = await db
    .select({ role: profiles.role })
    .from(profiles)
    .where(eq(profiles.id, id))
    .limit(1);

  return result[0]?.role ?? null;
}
