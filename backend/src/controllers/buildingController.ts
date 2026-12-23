import type { NextFunction, Request, Response } from 'express';
import {
  addBuilding,
  editBuilding,
  listBuildings,
  removeBuilding,
} from '../services/buildingService.js';
import {
  buildingIdParamSchema,
  createBuildingSchema,
  updateBuildingSchema,
} from '../validators/buildingValidator.js';

export async function getBuildings(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const buildings = await listBuildings(req.user!.id);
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

    const building = await addBuilding(req.user!.id, parsed.data);
    res.status(201).json({ data: building });
  } catch (err) {
    next(err);
  }
}

export async function updateBuilding(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const params = buildingIdParamSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: 'Invalid building ID' });
      return;
    }

    const body = updateBuildingSchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: body.error.flatten().fieldErrors,
      });
      return;
    }

    const updated = await editBuilding(req.user!.id, params.data.id, body.data);
    if (!updated) {
      res.status(404).json({ error: 'Building not found' });
      return;
    }

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
}

export async function deleteBuilding(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const params = buildingIdParamSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: 'Invalid building ID' });
      return;
    }

    const deleted = await removeBuilding(req.user!.id, params.data.id);
    if (!deleted) {
      res.status(404).json({ error: 'Building not found' });
      return;
    }

    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
