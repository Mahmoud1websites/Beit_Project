import type { NextFunction, Request, Response } from 'express';
import {
  approveRentalRequest,
  cancelMyRentalRequest,
  DuplicateRentalRequestError,
  listAllRentalRequests,
  listTenantPortalData,
  rejectRentalRequest,
  RentalRequestNotFoundError,
  RentalRequestStateError,
  RentalUnitUnavailableError,
  signTenantLease,
  submitRentalRequest,
} from '../services/rentalRequestService.js';
import {
  createRentalRequestSchema,
  leaseSignParamSchema,
  rentalRequestIdParamSchema,
  signLeaseSchema,
} from '../validators/rentalRequestValidator.js';

/** Handles `POST /api/rental-requests` when a tenant submits a rent request on Discover. */
export async function createRentalRequest(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const parsed = createRentalRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }

    const requestRecord = await submitRentalRequest({
      unitId: parsed.data.unitId,
      tenantId: req.user!.id,
      startDate: parsed.data.startDate,
      durationMonths: parsed.data.durationMonths,
      tenantNote: parsed.data.tenantNote ?? null,
      tenantSignature: parsed.data.tenantSignature,
    });

    res.status(201).json({ data: requestRecord });
  } catch (err) {
    if (err instanceof RentalUnitUnavailableError) {
      res.status(409).json({ error: err.message });
      return;
    }
    if (err instanceof DuplicateRentalRequestError) {
      res.status(409).json({ error: err.message });
      return;
    }
    next(err);
  }
}

/** Handles `GET /api/rental-requests/mine` for the authenticated tenant portal. */
export async function getMyRentalRequests(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const data = await listTenantPortalData(req.user!.id);
    res.json({ data });
  } catch (err) {
    next(err);
  }
}

/** Handles `PATCH /api/rental-requests/:id/cancel` for a tenant cancelling their pending request. */
export async function cancelRentalRequest(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const params = rentalRequestIdParamSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: 'Invalid rental request ID' });
      return;
    }

    const updated = await cancelMyRentalRequest(params.data.id, req.user!.id);
    res.json({ data: updated });
  } catch (err) {
    if (err instanceof RentalRequestNotFoundError) {
      res.status(404).json({ error: err.message });
      return;
    }
    if (err instanceof RentalRequestStateError) {
      res.status(409).json({ error: err.message });
      return;
    }
    next(err);
  }
}

/** Handles `PATCH /api/rental-requests/leases/:leaseId/sign` for a tenant signing a lease. */
export async function handleSignTenantLease(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const params = leaseSignParamSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: 'Invalid lease ID' });
      return;
    }

    const body = signLeaseSchema.safeParse(req.body);
    if (!body.success) {
      res.status(400).json({
        error: 'Validation failed',
        details: body.error.flatten().fieldErrors,
      });
      return;
    }

    const updated = await signTenantLease(
      params.data.leaseId,
      req.user!.id,
      body.data.signature
    );
    if (!updated) {
      res.status(404).json({ error: 'Active lease not found' });
      return;
    }

    res.json({ data: updated });
  } catch (err) {
    next(err);
  }
}

/** Handles `GET /api/rental-requests` for the Landlord Portal. */
export async function getLandlordRentalRequests(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const items = await listAllRentalRequests(req.user!.id);
    res.json({ data: items });
  } catch (err) {
    next(err);
  }
}

/** Handles `POST /api/rental-requests/:id/approve` when landlord clicks Rent / Approve. */
export async function handleApproveRentalRequest(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const params = rentalRequestIdParamSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: 'Invalid rental request ID' });
      return;
    }

    const result = await approveRentalRequest(params.data.id, req.user!.id);
    res.json({ data: result });
  } catch (err) {
    if (err instanceof RentalRequestNotFoundError) {
      res.status(404).json({ error: err.message });
      return;
    }
    if (err instanceof RentalRequestStateError) {
      res.status(409).json({ error: err.message });
      return;
    }
    next(err);
  }
}

/** Handles `PATCH /api/rental-requests/:id/reject` when landlord declines a request. */
export async function handleRejectRentalRequest(
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const params = rentalRequestIdParamSchema.safeParse(req.params);
    if (!params.success) {
      res.status(400).json({ error: 'Invalid rental request ID' });
      return;
    }

    const updated = await rejectRentalRequest(params.data.id, req.user!.id);
    res.json({ data: updated });
  } catch (err) {
    if (err instanceof RentalRequestNotFoundError) {
      res.status(404).json({ error: err.message });
      return;
    }
    if (err instanceof RentalRequestStateError) {
      res.status(409).json({ error: err.message });
      return;
    }
    next(err);
  }
}
