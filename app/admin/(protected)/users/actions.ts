'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { RoleService, RoleServiceError } from '@/lib/services/role-service';
import { suspendRoleSchema, reactivateRoleSchema } from '@/lib/validators/role';

/**
 * Server Action for suspending an active user role.
 */
export async function suspendRoleAction(formData: FormData) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: 'Unauthorized: Admin session not found.' };
  }

  const userRoleIdStr = formData.get('userRoleId');
  const userRoleId = Number(userRoleIdStr);

  const parsed = suspendRoleSchema.safeParse({ userRoleId });
  if (!parsed.success) {
    return { error: 'Invalid User Role ID.' };
  }

  try {
    await RoleService.suspendRole(userRoleId, user.id);
    revalidatePath('/admin/users');
    revalidatePath('/admin/verification');
    return { success: true };
  } catch (error) {
    if (error instanceof RoleServiceError) {
      return { error: error.message };
    }
    console.error('Failed to suspend role:', error);
    return { error: 'An unexpected error occurred.' };
  }
}

/**
 * Server Action for reactivating a suspended user role.
 */
export async function reactivateRoleAction(formData: FormData) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();

  if (authError || !user) {
    return { error: 'Unauthorized: Admin session not found.' };
  }

  const userRoleIdStr = formData.get('userRoleId');
  const userRoleId = Number(userRoleIdStr);

  const parsed = reactivateRoleSchema.safeParse({ userRoleId });
  if (!parsed.success) {
    return { error: 'Invalid User Role ID.' };
  }

  try {
    await RoleService.reactivateRole(userRoleId, user.id);
    revalidatePath('/admin/users');
    revalidatePath('/admin/verification');
    return { success: true };
  } catch (error) {
    if (error instanceof RoleServiceError) {
      return { error: error.message };
    }
    console.error('Failed to reactivate role:', error);
    return { error: 'An unexpected error occurred.' };
  }
}
