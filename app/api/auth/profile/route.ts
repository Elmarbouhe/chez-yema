import { NextResponse, type NextRequest } from 'next/server';
import { z } from 'zod';
import { eq } from 'drizzle-orm';
import { getMobileUser } from '@/lib/api/mobile-auth';
import { db } from '@/lib/db';
import { profiles } from '@/lib/db/schema';

// ─── Validation ───────────────────────────────────────────────────────────────

const updateProfileSchema = z.object({
  full_name: z.string().min(2).max(255).optional(),
  phone: z.string().min(7).max(30).optional(),
  avatar_url: z.string().url().optional(),
  city: z.string().min(2).max(100).optional(),
});

/**
 * PATCH /api/auth/profile
 *
 * Updates the authenticated user's own profile fields.
 * Users cannot change their own role through this endpoint.
 *
 * Headers required:
 *   Authorization: Bearer <supabase_access_token>
 *   Content-Type: application/json
 *
 * Body (all fields optional, at least one required):
 *   { full_name?, phone?, avatar_url?, city? }
 *
 * Response 200: { message: string, profile: { ... } }
 * Response 400: { error: string, details?: object }
 * Response 401: { error: string }
 * Response 404: { error: string }
 */
export async function PATCH(request: NextRequest) {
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

  const parsed = updateProfileSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid fields.', details: parsed.error.flatten() },
      { status: 400 },
    );
  }

  const { full_name, phone, avatar_url, city } = parsed.data;

  // Require at least one field
  if (!full_name && !phone && !avatar_url && !city) {
    return NextResponse.json(
      { error: 'Provide at least one field to update: full_name, phone, avatar_url, or city.' },
      { status: 400 },
    );
  }

  // 3. Build update payload
  const fieldsToUpdate: Record<string, string> = {};
  if (full_name) fieldsToUpdate.fullName = full_name;
  if (phone) fieldsToUpdate.phone = phone;
  if (avatar_url) fieldsToUpdate.avatarUrl = avatar_url;
  if (city) fieldsToUpdate.city = city;

  // 4. Apply update
  const updated = await db
    .update(profiles)
    .set(fieldsToUpdate)
    .where(eq(profiles.id, user.id))
    .returning();

  if (!updated[0]) {
    return NextResponse.json(
      { error: 'Profile not found. Ensure the SQL migration has been run.' },
      { status: 404 },
    );
  }

  return NextResponse.json({
    message: 'Profile updated successfully.',
    profile: {
      id: updated[0].id,
      role: updated[0].role,
      full_name: updated[0].fullName,
      phone: updated[0].phone,
      avatar_url: updated[0].avatarUrl,
      city: updated[0].city,
    },
  });
}
