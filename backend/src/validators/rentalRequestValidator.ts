import { z } from 'zod';

export const simpleCreateRentalRequestSchema = z.object({
  unitId: z.string().uuid('Invalid unit ID'),
});

export const createRentalRequestSchema = z.object({
  unitId: z.string().uuid('Invalid unit ID'),
  startDate: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, 'Start date must be YYYY-MM-DD')
    .refine((value) => !Number.isNaN(Date.parse(value)), 'Start date is not a real date')
    // One day of slack, because the tenant's "today" can be behind the server's.
    .refine(
      (value) => Date.parse(value) >= Date.now() - 2 * 24 * 60 * 60 * 1000,
      'Start date cannot be in the past'
    ),
  tenantNote: z.string().trim().max(1000).optional(),
});

/** Validates `:id` route parameter as UUID. */
export const rentalRequestIdParamSchema = z.object({
  id: z.string().uuid('Invalid rental request ID'),
});

export const rentalRequestIdParamsSchema = rentalRequestIdParamSchema;

/** Validates `:leaseId` route parameter as UUID. */
export const leaseSignParamSchema = z.object({
  leaseId: z.string().uuid('Invalid lease ID'),
});

/** Validates tenant signature body for signing a landlord-created lease. */
export const signLeaseSchema = z.object({
  signature: z.string().trim().min(2, 'Please type your full name to sign').max(160),
});

/** Validates the optional reason a tenant gives when denying a lease. */
export const denyLeaseSchema = z.object({
  reason: z.string().trim().max(500, 'Reason cannot exceed 500 characters').optional(),
});
