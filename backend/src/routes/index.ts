import { Router } from 'express';
import adminRoutes from './admin.routes.js';
import authRoutes from './auth.routes.js';
import buildingRouter from './buildingRoutes.js';
import financialReportRouter from './financialReportRoutes.js';
import leaseRouter from './leaseRoutes.js';
import landlordTicketRoutes from './landlordTicket.routes.js';
import maintenancePayRouter from './maintenancePayRoutes.js';
import publicRoutes from './public.routes.js';
import rentLedgerRouter from './rentLedgerRoutes.js';
import rentalRequestRouter from './rentalRequest.routes.js';
import rentalRequestRouter from './rentalRequestRoutes.js';
import technicianTicketRoutes from './technicianTicket.routes.js';
import unitRouter from './unitRoutes.js';
import userRoutes from './user.routes.js';

const router = Router();

// A simple route to check that the server is alive
router.get('/health', (_req, res) => {
  res.json({
    success: true,
    message: 'Beit API is running',
  });
});

router.use('/public', publicRoutes); // /api/public/...
router.use('/auth', authRoutes); // /api/auth/...
router.use('/users', userRoutes); // /api/users/...
router.use('/tickets', technicianTicketRoutes); // Keep before tenant ticket routes.
router.use('/landlord/tickets', landlordTicketRoutes);
router.use('/admin', adminRoutes); // /api/admin/...
router.use('/buildings', buildingRouter); // /api/buildings/...
router.use('/units', unitRouter); // /api/units/...
router.use('/leases', leaseRouter); // /api/leases/...
router.use('/rental-requests', rentalRequestRouter); // /api/rental-requests/...
router.use('/rent-ledger', rentLedgerRouter); // /api/rent-ledger/...
router.use('/rental-requests', rentalRequestRouter); // /api/rental-requests/...
router.use('/maintenance-pay', maintenancePayRouter); // /api/maintenance-pay/...
router.use('/financial-report', financialReportRouter); // /api/financial-report/...

export default router;
