import { NextResponse, type NextRequest } from 'next/server';
import { getMobileUser } from '@/lib/api/mobile-auth';
import { getProfileById, getUserRolesMatrix } from '@/lib/db/queries';

/**
 * GET /api/auth/me
 *
 * Returns the authenticated user's profile and roles matrix.
 * Used by all three mobile apps to bootstrap the app after sign-in.
 *
 * Headers required:
 *   Authorization: Bearer <supabase_access_token>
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

  // 3. Fetch user roles matrix
  const roles = await getUserRolesMatrix(user.id);

  // 4. Return merged user data
  return NextResponse.json({
    id: user.id,
    email: user.email,
    full_name: profile.fullName,
    phone: profile.phone,
    avatar_url: profile.avatarUrl,
    city: profile.city,
    created_at: profile.createdAt,
    roles: roles.map((r) => ({
      role: r.role,
      status: r.status,
      applied_at: r.appliedAt,
      reviewed_at: r.reviewedAt,
      rejection_reason: r.rejectionReason,
    })),
  });
}
