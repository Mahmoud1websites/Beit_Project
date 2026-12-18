import { Router } from 'express';
import {
  createLease,
  getLeases,
  getLeaseTenants,
  handleTerminateLease,
} from '../controllers/leaseController.js';
import { uploadLeasePdf } from '../middlewares/uploadLeasePdf.js';

// Lease CRUD and tenant-lookup routes mounted at `/api/leases`.
const leaseRouter = Router();

leaseRouter.get('/', getLeases);
leaseRouter.get('/tenants', getLeaseTenants);
leaseRouter.post('/', uploadLeasePdf.single('document'), createLease);
leaseRouter.patch('/:id/terminate', handleTerminateLease);

export default leaseRouter;
