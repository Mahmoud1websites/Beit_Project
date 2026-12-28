import type { NextFunction, Request, Response } from 'express';
import {
  addUnit,
  BuildingNotFoundError,
  DuplicateUnitError,
  editUnit,
  listUnits,
  removeUnit,
} from '../services/unitService.js';
import {
  createUnitSchema,
  unitIdParamSchema,
  unitQuerySchema,
  updateUnitSchema,
} from '../validators/unitValidator.js';

/** Handles `GET /api/units` with optional `buildingId` and `status` filters. */
export async function getUnits(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const query = unitQuerySchema.safeParse(req.query);
    if (!query.success) {
      res.status(400).json({
        error: 'Invalid query parameters',
        details: query.error.flatten().fieldErrors,
      });
      return;
    }

    const units = await listUnits({ ...query.data, landlordId: req.user!.id });
    res.json({ data: units });
  } catch (err) {
    next(err);
  }
}

/** Handles `POST /api/units` to create a unit inside an existing building. */
export async function createUnit(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = createUnitSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const unit = await addUnit(req.user!.id, parsed.data);
    res.status(201).json({ data: unit });
  } catch (err) {
    if (err instanceof BuildingNotFoundError) {
      res.status(404).json({ error: err.message });
      return;
    }
    if (err instanceof DuplicateUnitError) {
      res.status(409).json({ error: err.message });
      return;
    }
    next(err);
  }
}

/** Handles `PUT` and `PATCH /api/units/:id` to update an existing unit. */
export async function updateUnit(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const params = unitIdParamSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: 'Invalid unit ID' });
      return;
    }

    const parsed = updateUnitSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const updated = await editUnit(req.user!.id, params.data.id, parsed.data);
    if (!updated) {
      res.status(404).json({ error: 'Unit not found' });
      return;
    }

    res.json({ data: updated });
  } catch (err) {
    if (err instanceof BuildingNotFoundError) {
      res.status(404).json({ error: err.message });
      return;
    }
    if (err instanceof DuplicateUnitError) {
      res.status(409).json({ error: err.message });
      return;
    }
    next(err);
  }
}

/** Handles `DELETE /api/units/:id` to soft-delete a unit. */
export async function deleteUnit(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const params = unitIdParamSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: 'Invalid unit ID' });
      return;
    }

    const deleted = await removeUnit(req.user!.id, params.data.id);
    if (!deleted) {
      res.status(404).json({ error: 'Unit not found' });
      return;
    }

    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
