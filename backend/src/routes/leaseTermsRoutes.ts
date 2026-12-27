import { Router } from 'express';
import {
  getLeaseTerms,
  putLeaseTerms,
  removeLeaseTerms,
} from '../controllers/leaseTermsController.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';
import { uploadLeasePdf } from '../middlewares/uploadLeasePdf.js';

// Terms offered on vacant units, mounted at `/api/lease-terms`.
const leaseTermsRouter = Router();

leaseTermsRouter.use(authenticate, authorize('landlord'));
leaseTermsRouter.get('/', getLeaseTerms);
leaseTermsRouter.put('/', uploadLeasePdf.single('document'), putLeaseTerms);
leaseTermsRouter.delete('/:id', removeLeaseTerms);

export default leaseTermsRouter;
