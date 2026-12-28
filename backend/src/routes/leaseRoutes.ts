import { Router } from 'express';
import {
  createBuildingLeases,
  createLease,
  getLeases,
  getLeaseTenants,
  handleRenewLease,
  handleTerminateLease,
} from '../controllers/leaseController.js';
import { uploadLeasePdf } from '../middlewares/uploadLeasePdf.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';

// Lease CRUD and tenant-lookup routes mounted at `/api/leases`.
const leaseRouter = Router();

leaseRouter.use(authenticate, authorize('landlord'));
leaseRouter.get('/', getLeases);
leaseRouter.get('/tenants', getLeaseTenants);
leaseRouter.post('/', uploadLeasePdf.single('document'), createLease);
leaseRouter.post('/building', uploadLeasePdf.single('document'), createBuildingLeases);
leaseRouter.patch('/:id/terminate', handleTerminateLease);
leaseRouter.patch('/:id/renew', handleRenewLease);

export default leaseRouter;
