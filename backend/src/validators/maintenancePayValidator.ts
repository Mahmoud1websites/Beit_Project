import { z } from 'zod';

/** Validates `GET /api/maintenance-pay` query parameters. */
export const maintenancePayQuerySchema = z.object({
  status: z
    .enum([
      'all',
      'open',
      'assigned',
      'in_progress',
      'resolved',
      'closed',
      'reopened',
    ])
    .optional()
    .default('all'),
  paymentStatus: z.enum(['all', 'paid', 'unpaid']).optional().default('all'),
  technicianId: z
    .string()
    .refine(
      (val) =>
        val === 'all' ||
        val === 'unassigned' ||
        z.string().uuid().safeParse(val).success,
      'Invalid technician filter'
    )
    .optional()
    .default('all'),
});

/** Validates `:id` route parameter as a ticket UUID. */
export const maintenanceTicketIdParamSchema = z.object({
  id: z.string().uuid('Invalid maintenance ticket ID'),
});

/** Validates `POST /api/maintenance-pay/:id/pay` request body. */
export const recordMaintenancePaymentSchema = z.object({
  repairCost: z.coerce
    .number({ message: 'Repair cost must be a valid number' })
    .positive('Repair cost must be greater than zero')
    .optional(),
  method: z.enum(['cash', 'bank_transfer', 'card', 'other']).default('cash'),
  paidAt: z
    .string()
    .trim()
    .refine(
      (val) => !val || !Number.isNaN(Date.parse(val)),
      'Invalid payment date'
    )
    .optional(),
});
