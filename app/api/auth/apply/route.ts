import { NextResponse, type NextRequest } from 'next/server';
import { getMobileUser } from '@/lib/api/mobile-auth';
import { applyRoleSchema } from '@/lib/validators/role';
import { RoleService, RoleServiceError } from '@/lib/services/role-service';

/**
 * POST /api/auth/apply
 *
 * Lets a client apply to become a cuisto or driver.
 *
 * Headers required:
 *   Authorization: Bearer <supabase_access_token>
 *   Content-Type: application/json
 *
 * Body:
 *   {
 *     "role": "cuisto" | "driver",
 *     "documents": {
 *       "identity_url": "string",
 *       "certification_url": "string (optional)",
 *       "license_url": "string (optional)"
 *     }
 *   }
 */
export async function POST(request: NextRequest) {
  // 1. Validate token
  const authResult = await getMobileUser(request);
  if (authResult instanceof NextResponse) return authResult;
  const { user } = authResult;

  // 2. Parse body
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: 'Request body must be valid JSON.' },
      { status: 400 }
    );
  }

  // 3. Validate input
  const parsed = applyRoleSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid request body.', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { role, documents, city } = parsed.data;
  
  try {
    // 4. Submit application via RoleService
    const result = await RoleService.applyForRole(user.id, role, documents, city);
    const statusCode = 'reapplied' in result ? 200 : 201;

    return NextResponse.json(result, { status: statusCode });
  } catch (error) {
    if (error instanceof RoleServiceError) {
      if (error.code === 'ROLE_EXISTS') {
        return NextResponse.json({ error: error.message }, { status: 409 });
      }
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    console.error('Failed to submit application:', error);
    return NextResponse.json(
      { error: 'An unexpected error occurred while processing your request.' },
      { status: 500 }
    );
  }
}
