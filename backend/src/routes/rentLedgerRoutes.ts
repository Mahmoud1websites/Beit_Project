import { Router } from 'express';
import {
  getRentLedger,
  getRentPaymentHistory,
  handleWaiveRentLateFee,
  recordRentPayment,
} from '../controllers/rentLedgerController.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';

// Rent ledger & payment recording routes mounted at `/api/rent-ledger`.
const rentLedgerRouter = Router();

rentLedgerRouter.use(authenticate, authorize('landlord'));
rentLedgerRouter.get('/', getRentLedger);
rentLedgerRouter.get('/history', getRentPaymentHistory);
rentLedgerRouter.patch('/:id/waive-late-fee', handleWaiveRentLateFee);
rentLedgerRouter.post('/:id/payments', recordRentPayment);

export default rentLedgerRouter;
