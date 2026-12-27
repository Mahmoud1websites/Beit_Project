import { z } from 'zod';

export const publicBuildingSearchSchema = z
  .object({
    city: z.string().trim().min(2).max(60).optional(),
    minRent: z.coerce.number().min(0).optional(),
    maxRent: z.coerce.number().min(0).optional(),
    bedrooms: z.coerce.number().int().min(0).max(10).optional(),
    vacantOnly: z
      .enum(['true', 'false'])
      .optional()
      .default('true')
      .transform((value) => value === 'true'),
    limit: z.coerce.number().int().min(1).max(20).optional().default(10),
    page: z.coerce.number().int().min(1).optional().default(1),
  })
  .superRefine((data, context) => {
    if (
      data.minRent !== undefined &&
      data.maxRent !== undefined &&
      data.minRent > data.maxRent
    ) {
      context.addIssue({
        code: 'custom',
        path: ['minRent'],
        message: 'minRent must be less than or equal to maxRent',
      });
    }
  });

export type PublicBuildingSearchQuery = z.infer<
  typeof publicBuildingSearchSchema
>;
