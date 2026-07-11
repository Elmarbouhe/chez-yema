import { eq, and } from 'drizzle-orm';
import { db } from '../db';
import { userRoles, roleAuditLog, profiles, type AppRole } from '../db/schema';

export class RoleServiceError extends Error {
  constructor(public code: string, message: string) {
    super(message);
    this.name = 'RoleServiceError';
  }
}

/**
 * Service to handle additive user role lifecycle and audit logging.
 */
export const RoleService = {
  /**
   * Submits a new or updated application for a role.
   */
  async applyForRole(userId: string, role: AppRole, documents: any, city: string) {
    if (role === 'client' || role === 'admin') {
      throw new RoleServiceError('INVALID_ROLE', 'Cannot apply for client or admin roles.');
    }

    return db.transaction(async (tx) => {
      // Update user's profile with the provided city
      await tx
        .update(profiles)
        .set({ city, updatedAt: new Date() })
        .where(eq(profiles.id, userId));

      // Check if user already has an application/assignment for this role
      const existing = await tx
        .select()
        .from(userRoles)
        .where(and(eq(userRoles.userId, userId), eq(userRoles.role, role)))
        .limit(1);

      const roleRow = existing[0];

      if (roleRow) {
        if (roleRow.status === 'active' || roleRow.status === 'pending' || roleRow.status === 'suspended') {
          throw new RoleServiceError(
            'ROLE_EXISTS',
            `You already have a ${roleRow.status} ${role} role.`
          );
        }

        // If rejected, allow re-application
        if (roleRow.status === 'rejected') {
          const oldStatus = roleRow.status;
          await tx
            .update(userRoles)
            .set({
              status: 'pending',
              documents,
              appliedAt: new Date(),
              reviewedAt: null,
              reviewedBy: null,
              rejectionReason: null,
            })
            .where(eq(userRoles.id, roleRow.id));

          // Log to audit log
          await tx.insert(roleAuditLog).values({
            userRoleId: roleRow.id,
            userId,
            role,
            oldStatus,
            newStatus: 'pending',
            reason: 'Re-application after rejection',
          });

          return { id: roleRow.id, userId, role, status: 'pending' as const, reapplied: true };
        }
      }

      // Create new application
      const [inserted] = await tx
        .insert(userRoles)
        .values({
          userId,
          role,
          status: 'pending',
          documents,
        })
        .returning();

      // Log to audit log
      await tx.insert(roleAuditLog).values({
        userRoleId: inserted.id,
        userId,
        role,
        oldStatus: null,
        newStatus: 'pending',
        reason: 'Initial role application',
      });

      return { id: inserted.id, userId, role, status: 'pending' as const };
    });
  },

  /**
   * Approves a pending role application.
   */
  async approveApplication(userRoleId: number, adminId: string) {
    return db.transaction(async (tx) => {
      const [roleRow] = await tx
        .select()
        .from(userRoles)
        .where(eq(userRoles.id, userRoleId))
        .limit(1);

      if (!roleRow) {
        throw new RoleServiceError('NOT_FOUND', 'Role application not found.');
      }

      if (roleRow.status !== 'pending') {
        throw new RoleServiceError('INVALID_STATUS', `Cannot approve application with status: ${roleRow.status}`);
      }

      await tx
        .update(userRoles)
        .set({
          status: 'active',
          reviewedAt: new Date(),
          reviewedBy: adminId,
        })
        .where(eq(userRoles.id, userRoleId));

      await tx.insert(roleAuditLog).values({
        userRoleId,
        userId: roleRow.userId,
        role: roleRow.role,
        oldStatus: 'pending',
        newStatus: 'active',
        changedBy: adminId,
        reason: 'Application approved',
      });

      return { id: userRoleId, status: 'active' as const };
    });
  },

  /**
   * Rejects a pending role application with a reason.
   */
  async rejectApplication(userRoleId: number, adminId: string, reason: string) {
    if (!reason || reason.trim() === '') {
      throw new RoleServiceError('REASON_REQUIRED', 'A rejection reason is required.');
    }

    return db.transaction(async (tx) => {
      const [roleRow] = await tx
        .select()
        .from(userRoles)
        .where(eq(userRoles.id, userRoleId))
        .limit(1);

      if (!roleRow) {
        throw new RoleServiceError('NOT_FOUND', 'Role application not found.');
      }

      if (roleRow.status !== 'pending') {
        throw new RoleServiceError('INVALID_STATUS', `Cannot reject application with status: ${roleRow.status}`);
      }

      await tx
        .update(userRoles)
        .set({
          status: 'rejected',
          reviewedAt: new Date(),
          reviewedBy: adminId,
          rejectionReason: reason,
        })
        .where(eq(userRoles.id, userRoleId));

      await tx.insert(roleAuditLog).values({
        userRoleId,
        userId: roleRow.userId,
        role: roleRow.role,
        oldStatus: 'pending',
        newStatus: 'rejected',
        changedBy: adminId,
        reason,
      });

      return { id: userRoleId, status: 'rejected' as const };
    });
  },

  /**
   * Suspends an active role.
   */
  async suspendRole(userRoleId: number, adminId: string) {
    return db.transaction(async (tx) => {
      const [roleRow] = await tx
        .select()
        .from(userRoles)
        .where(eq(userRoles.id, userRoleId))
        .limit(1);

      if (!roleRow) {
        throw new RoleServiceError('NOT_FOUND', 'Role row not found.');
      }

      if (roleRow.role === 'client') {
        throw new RoleServiceError('FORBIDDEN', 'The base client role cannot be suspended.');
      }

      if (roleRow.status !== 'active') {
        throw new RoleServiceError('INVALID_STATUS', 'Only active roles can be suspended.');
      }

      await tx
        .update(userRoles)
        .set({
          status: 'suspended',
        })
        .where(eq(userRoles.id, userRoleId));

      await tx.insert(roleAuditLog).values({
        userRoleId,
        userId: roleRow.userId,
        role: roleRow.role,
        oldStatus: 'active',
        newStatus: 'suspended',
        changedBy: adminId,
        reason: 'Role suspended by administrator',
      });

      return { id: userRoleId, status: 'suspended' as const };
    });
  },

  /**
   * Reactivates a suspended role.
   */
  async reactivateRole(userRoleId: number, adminId: string) {
    return db.transaction(async (tx) => {
      const [roleRow] = await tx
        .select()
        .from(userRoles)
        .where(eq(userRoles.id, userRoleId))
        .limit(1);

      if (!roleRow) {
        throw new RoleServiceError('NOT_FOUND', 'Role row not found.');
      }

      if (roleRow.status !== 'suspended') {
        throw new RoleServiceError('INVALID_STATUS', 'Only suspended roles can be reactivated.');
      }

      await tx
        .update(userRoles)
        .set({
          status: 'active',
        })
        .where(eq(userRoles.id, userRoleId));

      await tx.insert(roleAuditLog).values({
        userRoleId,
        userId: roleRow.userId,
        role: roleRow.role,
        oldStatus: 'suspended',
        newStatus: 'active',
        changedBy: adminId,
        reason: 'Role reactivated by administrator',
      });

      return { id: userRoleId, status: 'active' as const };
    });
  },
};
