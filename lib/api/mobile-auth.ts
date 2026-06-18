import 'server-only';
import { createServerClient } from '@supabase/ssr';
import { NextResponse } from 'next/server';

/**
 * Validates the Bearer token sent from mobile apps and returns the
 * authenticated Supabase user. Returns a 401 NextResponse on failure.
 *
 * Usage in a Route Handler:
 *   const result = await getMobileUser(request);
 *   if (result instanceof NextResponse) return result;  // 401 response
 *   const { user, supabase } = result;
 */
export async function getMobileUser(request: Request) {
  const authHeader = request.headers.get('Authorization');
  const token = authHeader?.startsWith('Bearer ')
    ? authHeader.slice(7)
    : null;

  if (!token) {
    return NextResponse.json(
      { error: 'Missing Authorization header. Expected: Bearer <access_token>' },
      { status: 401 },
    );
  }

  // Create a stateless Supabase client (no cookies — mobile uses JWT directly)
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      global: { headers: { Authorization: `Bearer ${token}` } },
      cookies: { getAll: () => [], setAll: () => {} },
    },
  );

  const { data: { user }, error } = await supabase.auth.getUser();

  if (error || !user) {
    return NextResponse.json(
      { error: 'Invalid or expired token. Please sign in again.' },
      { status: 401 },
    );
  }

  return { user, supabase };
}
