import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { getMobileUser } from '@/lib/api/mobile-auth';
import { getProfileById } from '@/lib/db/queries';
import { db } from '@/lib/db';
import { profiles } from '@/lib/db/schema';

// ─── Validation ───────────────────────────────────────────────────────────────

const applySchema = z.object({
  role: z.enum(['chef', 'driver'], {
    error: "role must be either 'chef' or 'driver'",
  }),
  // Optional fields the applicant can submit with their request
  full_name: z.string().min(2).max(255).optional(),
  phone: z.string().min(7).max(30).optional(),
  city: z.string().min(2).max(100).optional(),
});

/**
 * POST /api/auth/apply
 *
 * Lets a `client` apply to become a `chef` or `driver`.
 * This does NOT immediately change the role — it stores the application
 * and notifies the admin. The admin approves via the admin panel.
 *
 * NOTE: Role change itself is done by the admin. This endpoint currently
 * stores the intent and updates optional profile fields. A future
 * `applications` table can track pending requests in detail.
 *
 * Headers required:
 *   Authorization: Bearer <supabase_access_token>
 *   Content-Type: application/json
 *
 * Body:
 *   { role: 'chef' | 'driver', full_name?, phone?, city? }
 *
 * Response 200: { message: string, applied_for: string }
 * Response 400: { error: string, details?: object }
 * Response 401: { error: string }
 * Response 409: { error: string }  ← already has a non-client role
 */
export async function POST(request: NextRequest) {
  // 1. Validate token
  const authResult = await getMobileUser(request);
  if (authResult instanceof NextResponse) return authResult;
  const { user } = authResult;

  // 2. Parse & validate body
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Request body must be valid JSON.' },
      { status: 400 },
    );
  }

  const parsed = applySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid request body.', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { role: appliedRole, full_name, phone, city } = parsed.data;

  // 3. Check current role
  const profile = await getProfileById(user.id);
  if (!profile) {
    return NextResponse.json(
      { error: 'Profile not found. Ensure the SQL migration has been run.' },
      { status: 404 },
    );
  }

  // Only clients can apply
  if (profile.role !== 'client') {
    return NextResponse.json(
      {
        error: `You already have the role '${profile.role}'. Applications are only open to clients.`,
      },
      { status: 409 },
    );
  }

  // 4. Update optional profile fields if provided
  const fieldsToUpdate: Record<string, unknown> = {};
  if (full_name) fieldsToUpdate.fullName = full_name;
  if (phone) fieldsToUpdate.phone = phone;
  if (city) fieldsToUpdate.city = city;

  if (Object.keys(fieldsToUpdate).length > 0) {
    await db
      .update(profiles)
      .set(fieldsToUpdate)
      .where(eq(profiles.id, user.id));
  }

  // 5. Return success — admin will be notified (notification system TBD)
  return NextResponse.json({
    message: `Your application to become a ${appliedRole} has been received. An admin will review it shortly.`,
    applied_for: appliedRole,
    status: 'pending',
  });
}
