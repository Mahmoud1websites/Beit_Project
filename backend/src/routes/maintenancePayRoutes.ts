import { Router } from 'express';
import {
  getMaintenancePayments,
  handleWaiveMaintenanceLateFee,
  payMaintenanceTicket,
  unpayMaintenanceTicket,
} from '../controllers/maintenancePayController.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';

// Maintenance payments routes mounted at `/api/maintenance-pay`.
const maintenancePayRouter = Router();

maintenancePayRouter.use(authenticate, authorize('landlord'));
maintenancePayRouter.get('/', getMaintenancePayments);
maintenancePayRouter.post('/:id/pay', payMaintenanceTicket);
maintenancePayRouter.patch('/:id/waive-late-fee', handleWaiveMaintenanceLateFee);
maintenancePayRouter.patch('/:id/unpaid', unpayMaintenanceTicket);

export default maintenancePayRouter;
