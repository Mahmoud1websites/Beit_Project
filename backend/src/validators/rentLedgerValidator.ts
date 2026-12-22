import { z } from 'zod';

/** Validates `GET /api/rent-ledger` query parameters. */
export const rentLedgerQuerySchema = z.object({
  month: z
    .string()
    .regex(/^\d{4}-(0[1-9]|1[0-2])$/, 'Month must be in YYYY-MM format')
    .optional(),
  status: z
    .enum(['all', 'pending', 'partial', 'paid', 'overdue'])
    .optional()
    .default('all'),
});

/** Validates `:id` route parameter as a UUID. */
export const rentRecordIdParamSchema = z.object({
  id: z.string().uuid('Invalid rent record ID'),
});

/** Validates `POST /api/rent-ledger/:id/payments` request body. */
export const recordPaymentSchema = z.object({
  amount: z.coerce
    .number({ message: 'Amount must be a valid number' })
    .positive('Payment amount must be greater than zero'),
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
