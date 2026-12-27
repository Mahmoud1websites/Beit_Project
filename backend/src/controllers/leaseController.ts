import fs from 'node:fs/promises';
import type { NextFunction, Request, Response } from 'express';
import { BuildingUnavailableError } from '../repositories/leaseRepository.js';
import {
  addBuildingLeases,
  addLease,
  LeaseOverlapError,
  listLeases,
  listTenants,
  renewLease,
  TenantNotFoundError,
  terminateLease,
  UnitNotFoundError,
} from '../services/leaseService.js';
import {
  createBuildingLeasesSchema,
  createLeaseSchema,
  leaseIdParamSchema,
  renewLeaseSchema,
} from '../validators/leaseValidator.js';

/** Handles `GET /api/leases` returning all leases. */
export async function getLeases(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const leases = await listLeases(req.user!.id);
    res.json({ data: leases });
  } catch (err) {
    next(err);
  }
}

/** Handles `GET /api/leases/tenants` returning selectable tenant accounts. */
export async function getLeaseTenants(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const tenants = await listTenants(req.user!.id);
    res.json({ data: tenants });
  } catch (err) {
    next(err);
  }
}

/** Handles `POST /api/leases` with optional PDF contract upload and overlap detection. */
export async function createLease(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const uploadedFile = req.file;
  // Remove orphaned uploaded PDF if validation or DB insertion fails.
  const cleanupUploadedFile = async () => {
    if (uploadedFile) {
      await fs.unlink(uploadedFile.path).catch(() => undefined);
    }
  };

  try {
    const parsed = createLeaseSchema.safeParse(req.body);
    if (!parsed.success) {
      await cleanupUploadedFile();
      res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const lease = await addLease(req.user!.id, {
      ...parsed.data,
      documentUrl: uploadedFile
        ? `/uploads/leases/${uploadedFile.filename}`
        : null,
      documentName: uploadedFile ? uploadedFile.originalname : null,
    });

    res.status(201).json({ data: lease });
  } catch (err) {
    await cleanupUploadedFile();

    if (err instanceof UnitNotFoundError || err instanceof TenantNotFoundError) {
      res.status(404).json({ error: err.message });
      return;
    }
    if (err instanceof LeaseOverlapError) {
      res.status(409).json({
        error: err.message,
        overlap: err.overlap,
      });
      return;
    }
    next(err);
  }
}

/** Handles `POST /api/leases/building` to lease every unit of a building to one tenant. */
export async function createBuildingLeases(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  const uploadedFile = req.file;
  const cleanupUploadedFile = async () => {
    if (uploadedFile) await fs.unlink(uploadedFile.path).catch(() => undefined);
  };

  try {
    const parsed = createBuildingLeasesSchema.safeParse(req.body);
    if (!parsed.success) {
      await cleanupUploadedFile();
      res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const leases = await addBuildingLeases(req.user!.id, {
      ...parsed.data,
      documentUrl: uploadedFile ? `/uploads/leases/${uploadedFile.filename}` : null,
      documentName: uploadedFile ? uploadedFile.originalname : null,
    });
    res.status(201).json({ data: leases });
  } catch (err) {
    await cleanupUploadedFile();
    if (err instanceof TenantNotFoundError) {
      res.status(404).json({ error: err.message });
      return;
    }
    if (err instanceof BuildingUnavailableError) {
      res.status(409).json({ error: err.message, units: err.units });
      return;
    }
    next(err);
  }
}

/** Handles `PATCH /api/leases/:id/terminate` to terminate an active lease. */
export async function handleTerminateLease(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const params = leaseIdParamSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: 'Invalid lease ID' });
      return;
    }

    const updated = await terminateLease(req.user!.id, params.data.id);
    if (!updated) {
      res.status(404).json({ error: 'Active lease not found' });
      return;
    }

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
}

/** Handles `PATCH /api/leases/:id/renew` to renew the active lease. */
export async function handleRenewLease(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const params = leaseIdParamSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: 'Invalid lease ID' });
      return;
    }
    const parsed = renewLeaseSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const updated = await renewLease(req.user!.id, params.data.id, parsed.data);
    if (!updated) {
      res.status(404).json({ error: 'Active lease not found' });
      return;
    }
    res.json({ data: updated });
  } catch (err) {
    if (err instanceof LeaseOverlapError) {
      res.status(409).json({ error: err.message, overlap: err.overlap });
      return;
    }
    next(err);
  }
}
