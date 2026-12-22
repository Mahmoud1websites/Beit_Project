import { Router } from 'express';
import {
  getRentLedger,
  recordRentPayment,
} from '../controllers/rentLedgerController.js';

// Rent ledger & payment recording routes mounted at `/api/rent-ledger`.
const rentLedgerRouter = Router();

rentLedgerRouter.get('/', getRentLedger);
rentLedgerRouter.post('/:id/payments', recordRentPayment);

export default rentLedgerRouter;
