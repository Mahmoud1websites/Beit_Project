import type { NextFunction, Request, Response } from 'express';
import { publicBuildingSearchSchema } from '../validators/publicBuildingValidator.js';
import { searchPublicBuildings } from '../services/publicBuildingService.js';
import { AppError } from '../utils/AppError.js';

export async function searchPublicBuildingsController(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const parsed = publicBuildingSearchSchema.safeParse(req.query);
  if (!parsed.success) {
    const errors = parsed.error.issues.map((issue) => ({
      field: issue.path.join('.') || 'query',
      message: issue.message,
    }));
    next(
      new AppError(
        'Invalid public building search filters',
        400,
        errors,
        'VALIDATION_ERROR'
      )
    );
    return;
  }

  try {
    const result = await searchPublicBuildings(parsed.data);
    res.status(200).json({
      success: true,
      data: { buildings: result.buildings },
      meta: {
        total: result.total,
        page: result.page,
        limit: result.limit,
        totalPages: result.totalPages,
      },
    });
  } catch (error) {
    next(error);
  }
}
