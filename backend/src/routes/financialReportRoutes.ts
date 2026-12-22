import { Router } from 'express';
import { handleGetFinancialReport } from '../controllers/financialReportController.js';

// Financial report analytics routes mounted at `/api/financial-report`.
const financialReportRouter = Router();

financialReportRouter.get('/', handleGetFinancialReport);

export default financialReportRouter;
