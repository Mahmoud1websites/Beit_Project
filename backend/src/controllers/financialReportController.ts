import type { NextFunction, Request, Response } from 'express';
import { getFinancialReport } from '../services/financialReportService.js';
import { financialReportQuerySchema } from '../validators/financialReportValidator.js';

/** Handles `GET /api/financial-report?buildingId=...&months=...` for landlord financial analytics. */
export async function handleGetFinancialReport(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = financialReportQuerySchema.safeParse(req.query);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const report = await getFinancialReport(req.user!.id, parsed.data);
    res.json({ data: report });
  } catch (err) {
    next(err);
  }
}
