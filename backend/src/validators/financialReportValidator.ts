import { z } from 'zod';

/** Validates `GET /api/financial-report` query parameters. */
export const financialReportQuerySchema = z.object({
  buildingId: z
    .string()
    .refine(
      (val) => val === 'all' || z.string().uuid().safeParse(val).success,
      'Invalid building ID'
    )
    .optional()
    .default('all'),
  months: z.coerce.number().int().min(3).max(24).optional().default(6),
});
