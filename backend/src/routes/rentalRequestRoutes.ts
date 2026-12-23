import { Router } from 'express';
import {
  cancelRentalRequest,
  createRentalRequest,
  getLandlordRentalRequests,
  getMyRentalRequests,
  handleApproveRentalRequest,
  handleRejectRentalRequest,
  handleSignTenantLease,
} from '../controllers/rentalRequestController.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';

// Rental request & tenant lease signing routes mounted at `/api/rental-requests`.
const rentalRequestRouter = Router();

// Tenant endpoints (require authenticated tenant JWT).
rentalRequestRouter.post(
  '/',
  authenticate,
  authorize('tenant'),
  createRentalRequest
);
rentalRequestRouter.get(
  '/mine',
  authenticate,
  authorize('tenant'),
  getMyRentalRequests
);
rentalRequestRouter.patch(
  '/:id/cancel',
  authenticate,
  authorize('tenant'),
  cancelRentalRequest
);
rentalRequestRouter.patch(
  '/leases/:leaseId/sign',
  authenticate,
  authorize('tenant'),
  handleSignTenantLease
);

// Landlord endpoints (matching existing landlord portal API style).
rentalRequestRouter.get(
  '/',
  authenticate,
  authorize('landlord'),
  getLandlordRentalRequests
);
rentalRequestRouter.post(
  '/:id/approve',
  authenticate,
  authorize('landlord'),
  handleApproveRentalRequest
);
rentalRequestRouter.patch(
  '/:id/reject',
  authenticate,
  authorize('landlord'),
  handleRejectRentalRequest
);

export default rentalRequestRouter;
