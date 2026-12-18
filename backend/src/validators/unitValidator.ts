import { z } from 'zod';

// Shared field rules reused by both create and update unit request validators.
const unitFields = {
  buildingId: z.string().uuid('Valid building selection is required'),
  unitNumber: z.string().trim().min(1, 'Unit number is required').max(40),
  unitType: z.enum(['apartment', 'shop', 'office', 'studio']).default('apartment'),
  floor: z.coerce.number().int().min(-5, 'Invalid floor').max(200),
  sizeM2: z
    .union([z.coerce.number().positive('Area must be greater than 0'), z.null()])
    .optional(),
  bedrooms: z
    .union([
      z.coerce.number().int().min(0, 'Bedrooms cannot be negative').max(50),
      z.null(),
    ])
    .optional(),
  monthlyRent: z.coerce
    .number()
    .positive('Monthly rent must be greater than 0')
    .max(1000000),
  status: z.enum(['vacant', 'occupied', 'under_maintenance']).default('vacant'),
  description: z.string().trim().max(1000).nullable().optional(),
};

/** Request body schema for `POST /api/units`. */
export const createUnitSchema = z.object(unitFields);

/** Request body schema for `PUT`/`PATCH /api/units/:id`. */
export const updateUnitSchema = z.object(unitFields);

/** Route parameter schema validating `:id` as a UUID. */
export const unitIdParamSchema = z.object({
  id: z.string().uuid('Invalid unit ID'),
});

/** Optional query-string filters for `GET /api/units`. */
export const unitQuerySchema = z.object({
  buildingId: z.string().uuid().optional(),
  status: z.enum(['vacant', 'occupied', 'under_maintenance']).optional(),
});
