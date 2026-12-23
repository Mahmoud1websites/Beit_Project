import { z } from 'zod';

export const createRentalRequestSchema = z.object({
  unitId: z.string().uuid(),
});

export const rentalRequestIdParamsSchema = z.object({
  id: z.string().uuid(),
});
