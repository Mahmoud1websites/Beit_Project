import { z } from 'zod';

export const createRentalRequestSchema = z.object({
  unitId: z.string().uuid(),
});

export const rentalRequestIdParamsSchema = z.object({
  id: z.string().uuid(),
/** Validates tenant submission for `POST /api/rental-requests`. */
export const createRentalRequestSchema = z.object({
  unitId: z.string().uuid('Invalid unit ID'),
  startDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Start date must be YYYY-MM-DD'),
  durationMonths: z.coerce
    .number()
    .int()
    .min(1, 'Duration must be at least 1 month')
    .max(60, 'Duration cannot exceed 60 months')
    .default(12),
  tenantNote: z.string().trim().max(1000).optional(),
  tenantSignature: z.string().trim().min(2, 'Signature is required').max(160),
});

/** Validates `:id` route parameter as UUID. */
export const rentalRequestIdParamSchema = z.object({
  id: z.string().uuid('Invalid rental request ID'),
});

/** Validates `:leaseId` route parameter as UUID. */
export const leaseSignParamSchema = z.object({
  leaseId: z.string().uuid('Invalid lease ID'),
});

/** Validates tenant signature body for signing a landlord-created lease. */
export const signLeaseSchema = z.object({
  signature: z.string().trim().min(2, 'Please type your full name to sign').max(160),
});
