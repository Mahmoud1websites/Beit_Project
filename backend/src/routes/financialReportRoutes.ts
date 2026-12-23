import { Router } from 'express';
import { handleGetFinancialReport } from '../controllers/financialReportController.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';

// Financial report analytics routes mounted at `/api/financial-report`.
const financialReportRouter = Router();

financialReportRouter.use(authenticate, authorize('landlord'));
financialReportRouter.get('/', handleGetFinancialReport);

export default financialReportRouter;
