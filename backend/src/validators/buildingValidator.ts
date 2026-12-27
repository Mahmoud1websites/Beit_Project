import { z } from 'zod';

const buildingFields = {
  name: z.string().trim().min(1, 'Building name is required').max(160),
  address: z.string().trim().min(1, 'Address or district is required').max(200),
  city: z.string().trim().min(1, 'City is required').max(120),
  floors: z.preprocess(
    (value) => (value === '' ? null : value),
    z
      .union([
        z.coerce.number().int().min(1, 'Floors must be at least 1').max(300),
        z.null(),
      ])
      .optional()
  ),
  imageUrl: z.string().max(500).nullable().optional(),
};

export const createBuildingSchema = z.object(buildingFields);

export const updateBuildingSchema = z.object(buildingFields);

export const buildingIdParamSchema = z.object({
  id: z.string().uuid('Invalid building ID'),
});
