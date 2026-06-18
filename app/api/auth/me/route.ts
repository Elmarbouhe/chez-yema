import { NextResponse, type NextRequest } from 'next/server';
import { getMobileUser } from '@/lib/api/mobile-auth';
import { getProfileById } from '@/lib/db/queries';

/**
 * GET /api/auth/me
 *
 * Returns the authenticated user's profile.
 * Used by all three mobile apps (Client, Chef, Driver) to bootstrap
 * the app after sign-in.
 *
 * Headers required:
 *   Authorization: Bearer <supabase_access_token>
 *
 * Response 200:
 *   {
 *     id: string,
 *     email: string,
 *     role: 'client' | 'chef' | 'driver' | 'admin',
 *     full_name: string | null,
 *     phone: string | null,
 *     avatar_url: string | null,
 *     city: string | null
 *   }
 *
 * Response 401: { error: string }
 * Response 404: { error: string }  ← profile row missing (run SQL migration)
 */
export async function GET(request: NextRequest) {
  // 1. Validate token
  const authResult = await getMobileUser(request);
  if (authResult instanceof NextResponse) return authResult;
  const { user } = authResult;

  // 2. Fetch profile from our DB
  const profile = await getProfileById(user.id);
  if (!profile) {
    return NextResponse.json(
      {
        error:
          'Profile not found. The database trigger may not have run. ' +
          'Check that the SQL migration has been applied.',
      },
      { status: 404 },
    );
  }

  // 3. Return merged user data
  return NextResponse.json({
    id: user.id,
    email: user.email,
    role: profile.role,
    full_name: profile.fullName,
    phone: profile.phone,
    avatar_url: profile.avatarUrl,
    city: profile.city,
    created_at: profile.createdAt,
  });
}
