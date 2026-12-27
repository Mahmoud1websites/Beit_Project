import { z } from 'zod';

const isoDateRegex = /^\d{4}-\d{2}-\d{2}$/;

/** Request body schema for `POST /api/leases` (multipart or JSON). */
export const createLeaseSchema = z
  .object({
    rentalRequestId: z.string().uuid().optional(),
    buildingId: z.string().uuid('Valid building selection is required'),
    unitId: z.string().uuid('Valid unit selection is required'),
    tenantId: z.uuid('Choose a tenant for this lease'),
    startDate: z.string().regex(isoDateRegex, 'Start date must be YYYY-MM-DD'),
    endDate: z.string().regex(isoDateRegex, 'End date must be YYYY-MM-DD'),
    monthlyRent: z.coerce
      .number()
      .positive('Monthly rent must be greater than 0')
      .max(1000000),
    deposit: z.coerce
      .number()
      .min(0, 'Security deposit cannot be negative')
      .max(5000000),
    paymentDueDay: z.coerce
      .number()
      .int()
      .min(1, 'Payment due day must be between 1 and 28')
      .max(28, 'Payment due day must be between 1 and 28')
      .default(1),
    rules: z
      .string()
      .trim()
      .min(1, 'Please specify at least one lease rule or term')
      .max(10000),
  })
  .refine((data) => data.endDate > data.startDate, {
    message: 'End date must be after start date',
    path: ['endDate'],
  });

/** Route parameter schema validating `:id` as a UUID. */
export const leaseIdParamSchema = z.object({
  id: z.string().uuid('Invalid lease ID'),
});

export const renewLeaseSchema = z
  .object({
    startDate: z.string().regex(isoDateRegex, 'Start date must be YYYY-MM-DD'),
    endDate: z.string().regex(isoDateRegex, 'End date must be YYYY-MM-DD'),
    monthlyRent: z.coerce.number().positive().max(1000000),
    deposit: z.coerce.number().min(0).max(5000000),
    paymentDueDay: z.coerce.number().int().min(1).max(28),
    rules: z.string().trim().min(1).max(10000),
  })
  .refine((data) => data.endDate > data.startDate, {
    message: 'End date must be after start date',
    path: ['endDate'],
  });

/** Request body schema for `POST /api/leases/building`. */
export const createBuildingLeasesSchema = z
  .object({
    buildingId: z.uuid('Valid building selection is required'),
    tenantId: z.uuid('Choose a tenant for this lease'),
    startDate: z.string().regex(isoDateRegex, 'Start date must be YYYY-MM-DD'),
    endDate: z.string().regex(isoDateRegex, 'End date must be YYYY-MM-DD'),
    depositMonths: z.coerce.number().min(0).max(24),
    paymentDueDay: z.coerce.number().int().min(1).max(28),
    rules: z.string().trim().min(1, 'Please specify at least one lease rule or term').max(10000),
  })
  .refine((data) => data.endDate > data.startDate, {
    message: 'End date must be after start date',
    path: ['endDate'],
  });

/** Request body schema for `PUT /api/lease-terms`. */
export const saveLeaseTermsSchema = z.object({
  buildingId: z.uuid('Valid building selection is required'),
  unitId: z.uuid('Valid unit selection is required').optional(),
  monthlyRent: z.coerce.number().positive().max(1000000).optional(),
  durationMonths: z.coerce.number().int().min(1).max(60),
  deposit: z.coerce.number().min(0).max(5000000).optional(),
  depositMonths: z.coerce.number().min(0).max(24).optional(),
  paymentDueDay: z.coerce.number().int().min(1).max(28),
  rules: z.string().trim().min(1, 'Please specify at least one lease rule or term').max(10000),
});
