import { Router } from 'express';
import {
  getMaintenancePayments,
  payMaintenanceTicket,
  unpayMaintenanceTicket,
} from '../controllers/maintenancePayController.js';

// Maintenance payments routes mounted at `/api/maintenance-pay`.
const maintenancePayRouter = Router();

maintenancePayRouter.get('/', getMaintenancePayments);
maintenancePayRouter.post('/:id/pay', payMaintenanceTicket);
maintenancePayRouter.patch('/:id/unpaid', unpayMaintenanceTicket);

export default maintenancePayRouter;
