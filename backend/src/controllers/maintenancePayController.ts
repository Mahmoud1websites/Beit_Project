import type { NextFunction, Request, Response } from 'express';
import {
  listMaintenancePayments,
  MaintenanceTicketNotFoundError,
  markMaintenanceUnpaid,
  MissingRepairCostError,
  recordMaintenancePayment,
  waiveMaintenanceLateFee,
} from '../services/maintenancePayService.js';
import {
  maintenancePayQuerySchema,
  maintenanceTicketIdParamSchema,
  recordMaintenancePaymentSchema,
} from '../validators/maintenancePayValidator.js';

/** Handles `GET /api/maintenance-pay` returning fix prices, technicians, statuses, and payment state. */
export async function getMaintenancePayments(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = maintenancePayQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const payload = await listMaintenancePayments(req.user!.id, parsed.data);
    res.json({ data: payload });
  } catch (err) {
    next(err);
  }
}

/** Handles `POST /api/maintenance-pay/:id/pay` to record tenant payment for a maintenance fix. */
export async function payMaintenanceTicket(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const paramParsed = maintenanceTicketIdParamSchema.safeParse(req.params);
    if (!paramParsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: paramParsed.error.flatten().fieldErrors,
      });
      return;
    }

    const bodyParsed = recordMaintenancePaymentSchema.safeParse(req.body);
    if (!bodyParsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: bodyParsed.error.flatten().fieldErrors,
      });
      return;
    }

    const updated = await recordMaintenancePayment(
      req.user!.id,
      paramParsed.data.id,
      bodyParsed.data
    );
    res.json({ data: updated });
  } catch (err) {
    if (err instanceof MaintenanceTicketNotFoundError) {
      res.status(404).json({ error: err.message });
      return;
    }
    if (err instanceof MissingRepairCostError) {
      res.status(400).json({ error: err.message });
      return;
    }
    next(err);
  }
}

/** Handles `PATCH /api/maintenance-pay/:id/unpaid` to revert payment state to unpaid. */
export async function unpayMaintenanceTicket(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const paramParsed = maintenanceTicketIdParamSchema.safeParse(req.params);
    if (!paramParsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: paramParsed.error.flatten().fieldErrors,
      });
      return;
    }

    const updated = await markMaintenanceUnpaid(req.user!.id, paramParsed.data.id);
    res.json({ data: updated });
  } catch (err) {
    if (err instanceof MaintenanceTicketNotFoundError) {
      res.status(404).json({ error: err.message });
      return;
    }
    next(err);
  }
}

/** Handles `PATCH /api/maintenance-pay/:id/waive-late-fee`. */
export async function handleWaiveMaintenanceLateFee(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const params = maintenanceTicketIdParamSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: 'Invalid maintenance ticket ID' });
      return;
    }
    await waiveMaintenanceLateFee(req.user!.id, params.data.id);
    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
