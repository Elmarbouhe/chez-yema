import { z } from 'zod';

export const applyRoleSchema = z.object({
  role: z.enum(['cuisto', 'driver'], {
    message: "Role must be 'cuisto' or 'driver'.",
  }),
  city: z.string().min(1, { message: 'City is required.' }),
  documents: z.object({
    identity_url: z.string().url({ message: 'A valid identity document URL is required.' }),
    certification_url: z.string().url().optional(),
    license_url: z.string().url().optional(),
  }),
});

export const approveRoleSchema = z.object({
  userRoleId: z.number({
    message: 'User Role ID must be a number.',
  }),
});

export const rejectRoleSchema = z.object({
  userRoleId: z.number({
    message: 'User Role ID must be a number.',
  }),
  reason: z.string({
    message: 'Rejection reason is required.',
  }).min(1, { message: 'Rejection reason is required.' }).trim(),
});

export const suspendRoleSchema = z.object({
  userRoleId: z.number({
    message: 'User Role ID must be a number.',
  }),
});

export const reactivateRoleSchema = z.object({
  userRoleId: z.number({
    message: 'User Role ID must be a number.',
  }),
});

export type ApplyRoleInput = z.infer<typeof applyRoleSchema>;
export type ApproveRoleInput = z.infer<typeof approveRoleSchema>;
export type RejectRoleInput = z.infer<typeof rejectRoleSchema>;
export type SuspendRoleInput = z.infer<typeof suspendRoleSchema>;
export type ReactivateRoleInput = z.infer<typeof reactivateRoleSchema>;
