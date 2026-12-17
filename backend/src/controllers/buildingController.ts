import type { NextFunction, Request, Response } from 'express';
import { addBuilding, listBuildings } from '../services/buildingService.js';
import { createBuildingSchema } from '../validators/buildingValidator.js';

export async function getBuildings(
  _req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const buildings = await listBuildings();
    res.json({ data: buildings });
  } catch (err) {
    next(err);
  }
}

export async function createBuilding(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = createBuildingSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const building = await addBuilding(parsed.data);
    res.status(201).json({ data: building });
  } catch (err) {
    next(err);
  }
}
