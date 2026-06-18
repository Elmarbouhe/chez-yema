import {
  pgTable,
  uuid,
  varchar,
  text,
  timestamp,
  pgEnum,
} from 'drizzle-orm/pg-core';
import { sql } from 'drizzle-orm';

// ─── Enums ────────────────────────────────────────────────────────────────────

export const roleEnum = pgEnum('role', ['client', 'chef', 'driver', 'admin']);

// ─── Tables ───────────────────────────────────────────────────────────────────

/**
 * profiles — mirrors auth.users from Supabase Auth.
 * A DB trigger (see supabase/migrations/001_profiles_and_trigger.sql)
 * automatically inserts a row here whenever a new auth.users row is created.
 */
export const profiles = pgTable('profiles', {
  id: uuid('id').primaryKey(),
  role: roleEnum('role').notNull().default('client'),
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

// ─── Types ────────────────────────────────────────────────────────────────────

export type Profile = typeof profiles.$inferSelect;
export type NewProfile = typeof profiles.$inferInsert;
export type Role = (typeof roleEnum.enumValues)[number];
