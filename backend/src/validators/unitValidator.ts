import { z } from 'zod';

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

export const createUnitSchema = z.object(unitFields);

export const updateUnitSchema = z.object(unitFields);

export const unitIdParamSchema = z.object({
  id: z.string().uuid('Invalid unit ID'),
});

export const unitQuerySchema = z.object({
  buildingId: z.string().uuid().optional(),
  status: z.enum(['vacant', 'occupied', 'under_maintenance']).optional(),
});
