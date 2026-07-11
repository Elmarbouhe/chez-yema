import 'server-only';
import { createClient } from '@supabase/supabase-js';

/**
 * Creates a Supabase client using the service-role key.
 * This client bypasses Row Level Security (RLS) policies.
 *
 * ⚠️ WARNING: Never expose this client to the browser.
 * Use strictly in server-side actions, services, and route handlers.
 */
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error(
      'Missing environment variables: NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY',
    );
  }

  return createClient(url, serviceKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
