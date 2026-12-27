import type { NextFunction, Request, Response } from 'express';
import {
  addRentPayment,
  AlreadyPaidError,
  getMonthlyRentLedger,
  listRentPaymentHistory,
  waiveRentLateFee,
  PaymentExceedsBalanceError,
  RentRecordNotFoundError,
} from '../services/rentLedgerService.js';
import {
  recordPaymentSchema,
  rentLedgerQuerySchema,
  rentRecordIdParamSchema,
} from '../validators/rentLedgerValidator.js';

/** Handles `GET /api/rent-ledger?month=YYYY-MM&status=all|paid|partial|overdue|pending`. */
export async function getRentLedger(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = rentLedgerQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const ledger = await getMonthlyRentLedger(
      req.user!.id,
      parsed.data.month,
      parsed.data.status
    );
    res.json({ data: ledger });
  } catch (err) {
    next(err);
  }
}

/** Handles `POST /api/rent-ledger/:id/payments` to record a full or partial rent payment. */
export async function recordRentPayment(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    // Validate `:id` UUID parameter and payment body before recording the transaction.
    const paramParsed = rentRecordIdParamSchema.safeParse(req.params);
    if (!paramParsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: paramParsed.error.flatten().fieldErrors,
      });
      return;
    }

    const bodyParsed = recordPaymentSchema.safeParse(req.body);
    if (!bodyParsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: bodyParsed.error.flatten().fieldErrors,
      });
      return;
    }

    const updated = await addRentPayment(
      req.user!.id,
      paramParsed.data.id,
      bodyParsed.data
    );
    res.status(201).json({ data: updated });
  } catch (err) {
    if (err instanceof RentRecordNotFoundError) {
      res.status(404).json({ error: err.message });
      return;
    }
    if (
      err instanceof PaymentExceedsBalanceError ||
      err instanceof AlreadyPaidError
    ) {
      res.status(409).json({ error: err.message });
      return;
    }
    next(err);
  }
}

/** Handles `GET /api/rent-ledger/history` with every recorded rent payment. */
export async function getRentPaymentHistory(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    res.json({ data: await listRentPaymentHistory(req.user!.id) });
  } catch (err) {
    next(err);
  }
}

/** Handles `PATCH /api/rent-ledger/:id/waive-late-fee`. */
export async function handleWaiveRentLateFee(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const params = rentRecordIdParamSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: 'Invalid rent record ID' });
      return;
    }
    await waiveRentLateFee(req.user!.id, params.data.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
