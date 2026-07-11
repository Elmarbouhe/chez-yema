'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { RoleService, RoleServiceError } from '@/lib/services/role-service';
import { approveRoleSchema, rejectRoleSchema } from '@/lib/validators/role';

/**
 * Server Action for approving a pending role application.
 */
export async function approveApplicationAction(formData: FormData) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: 'Unauthorized: Admin session not found.' };
  }

  const userRoleIdStr = formData.get('userRoleId');
  const userRoleId = Number(userRoleIdStr);

  const parsed = approveRoleSchema.safeParse({ userRoleId });
  if (!parsed.success) {
    return { error: 'Invalid User Role ID.' };
  }

  try {
    await RoleService.approveApplication(userRoleId, user.id);
    revalidatePath('/admin/verification');
    revalidatePath('/admin/users');
    return { success: true };
  } catch (error) {
    if (error instanceof RoleServiceError) {
      return { error: error.message };
    }
    console.error('Failed to approve application:', error);
    return { error: 'An unexpected error occurred.' };
  }
}

/**
 * Server Action for rejecting a pending role application with a reason.
 */
export async function rejectApplicationAction(formData: FormData) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: 'Unauthorized: Admin session not found.' };
  }

  const userRoleIdStr = formData.get('userRoleId');
  const userRoleId = Number(userRoleIdStr);
  const reason = formData.get('reason');

  const parsed = rejectRoleSchema.safeParse({ userRoleId, reason });
  if (!parsed.success) {
    const errors = parsed.error.flatten().fieldErrors;
    return { error: errors.reason?.[0] || 'Invalid input parameters.' };
  }

  try {
    await RoleService.rejectApplication(userRoleId, user.id, parsed.data.reason);
    revalidatePath('/admin/verification');
    revalidatePath('/admin/users');
    return { success: true };
  } catch (error) {
    if (error instanceof RoleServiceError) {
      return { error: error.message };
    }
    console.error('Failed to reject application:', error);
    return { error: 'An unexpected error occurred.' };
  }
}
