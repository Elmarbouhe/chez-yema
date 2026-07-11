import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  pgEnum,
  bigint,
  jsonb,
  unique,
} from 'drizzle-orm/pg-core';
import { sql, relations } from 'drizzle-orm';

// ─── Enums ────────────────────────────────────────────────────────────────────

export const roleEnum = pgEnum('role', ['client', 'chef', 'driver', 'admin']);
export const appRoleEnum = pgEnum('app_role', ['client', 'cuisto', 'driver', 'admin']);
export const appRoleStatusEnum = pgEnum('app_role_status', ['pending', 'active', 'suspended', 'rejected']);

// ─── Tables ───────────────────────────────────────────────────────────────────

/**
 * profiles — mirrors auth.users from Supabase Auth.
 * A DB trigger (see supabase/migrations/001_profiles_and_trigger.sql)
 * automatically inserts a row here whenever a new auth.users row is created.
 */
export const profiles = pgTable('profiles', {
  id: uuid('id').primaryKey(),
  role: roleEnum('role').notNull().default('client'),
  email: varchar('email', { length: 255 }),
  fullName: varchar('full_name', { length: 255 }),
  phone: varchar('phone', { length: 30 }),
  avatarUrl: text('avatar_url'),
  city: varchar('city', { length: 100 }),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .default(sql`now()`),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .default(sql`now()`),
});

/**
 * user_roles — one row per (user, role). A user can hold several rows simultaneously.
 */
export const userRoles = pgTable('user_roles', {
  id: bigint('id', { mode: 'number' }).primaryKey().generatedByDefaultAsIdentity(),
  userId: uuid('user_id').notNull().references(() => profiles.id, { onDelete: 'cascade' }),
  role: appRoleEnum('role').notNull(),
  status: appRoleStatusEnum('status').notNull().default('pending'),
  documents: jsonb('documents'),
  appliedAt: timestamp('applied_at', { withTimezone: true })
    .notNull()
    .default(sql`now()`),
  reviewedAt: timestamp('reviewed_at', { withTimezone: true }),
  reviewedBy: uuid('reviewed_by').references(() => profiles.id),
  rejectionReason: text('rejection_reason'),
}, (t) => [
  unique('user_roles_user_id_role_unique').on(t.userId, t.role),
]);

/**
 * role_audit_log — immutable append-only record of every status transition.
 */
export const roleAuditLog = pgTable('role_audit_log', {
  id: bigint('id', { mode: 'number' }).primaryKey().generatedByDefaultAsIdentity(),
  userRoleId: bigint('user_role_id', { mode: 'number' })
    .notNull()
    .references(() => userRoles.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => profiles.id, { onDelete: 'cascade' }),
  role: appRoleEnum('role').notNull(),
  oldStatus: appRoleStatusEnum('old_status'),
  newStatus: appRoleStatusEnum('new_status').notNull(),
  changedBy: uuid('changed_by').references(() => profiles.id),
  reason: text('reason'),
  changedAt: timestamp('changed_at', { withTimezone: true })
    .notNull()
    .default(sql`now()`),
});

// ─── Relations ────────────────────────────────────────────────────────────────

export const userRolesRelations = relations(userRoles, ({ one }) => ({
  profile: one(profiles, {
    fields: [userRoles.userId],
    references: [profiles.id],
  }),
  reviewer: one(profiles, {
    fields: [userRoles.reviewedBy],
    references: [profiles.id],
  }),
}));

export const roleAuditLogRelations = relations(roleAuditLog, ({ one }) => ({
  userRole: one(userRoles, {
    fields: [roleAuditLog.userRoleId],
    references: [userRoles.id],
  }),
  userProfile: one(profiles, {
    fields: [roleAuditLog.userId],
    references: [profiles.id],
  }),
  changedByProfile: one(profiles, {
    fields: [roleAuditLog.changedBy],
    references: [profiles.id],
  }),
}));

// ─── Types ────────────────────────────────────────────────────────────────────

export type Profile = typeof profiles.$inferSelect;
export type NewProfile = typeof profiles.$inferInsert;
export type Role = (typeof roleEnum.enumValues)[number];

export type UserRole = typeof userRoles.$inferSelect;
export type NewUserRole = typeof userRoles.$inferInsert;
export type AppRole = (typeof appRoleEnum.enumValues)[number];
export type AppRoleStatus = (typeof appRoleStatusEnum.enumValues)[number];

export type RoleAuditLog = typeof roleAuditLog.$inferSelect;
export type NewRoleAuditLog = typeof roleAuditLog.$inferInsert;
