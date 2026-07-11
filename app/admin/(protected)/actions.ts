'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { getUserActiveRoles } from '@/lib/db/queries';

// ─── Validation Schema ────────────────────────────────────────────────────────

const signInSchema = z.object({
  email: z.email({ error: 'Please enter a valid email address.' }),
  password: z.string().min(1, { error: 'Password is required.' }),
});

export type SignInState =
  | { errors?: { email?: string[]; password?: string[] }; message?: string }
  | undefined;

// ─── Actions ──────────────────────────────────────────────────────────────────

/**
 * Admin sign-in.
 * 1. Validates the form fields.
 * 2. Signs in via Supabase Auth (email + password).
 * 3. Verifies the user has the `admin` role in our profiles table.
 * 4. Redirects to /admin/dashboard on success.
 */
export async function signInWithPassword(
  state: SignInState,
  formData: FormData,
): Promise<SignInState> {
  // 1. Validate fields
  const parsed = signInSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
  });

  if (!parsed.success) {
    return { errors: parsed.error.flatten().fieldErrors };
  }

  const { email, password } = parsed.data;
  const supabase = await createClient();

  // 2. Authenticate with Supabase
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password,
  });

  if (error) {
    return { message: 'Invalid email or password. Please try again.' };
  }

  // 3. Verify admin role
  const activeRoles = await getUserActiveRoles(data.user.id);
  if (!activeRoles.includes('admin')) {
    // Sign them back out — they authenticated but are not an admin
    await supabase.auth.signOut();
    return {
      message:
        'Access denied. This portal is restricted to administrators only.',
    };
  }

  // 4. Redirect to dashboard
  redirect('/admin/dashboard');
}

/**
 * Admin sign-out.
 * Invalidates the Supabase session and redirects to the login page.
 */
export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect('/admin/login');
}
