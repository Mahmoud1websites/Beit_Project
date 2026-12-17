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

    const units = await listUnits(query.data);
    res.json({ data: units });
  } catch (err) {
    next(err);
  }
}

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

    const unit = await addUnit(parsed.data);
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

    const updated = await editUnit(params.data.id, parsed.data);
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

    const deleted = await removeUnit(params.data.id);
    if (!deleted) {
      res.status(404).json({ error: 'Unit not found' });
      return;
    }

    res.status(204).send();
  } catch (err) {
    next(err);
  }
}
