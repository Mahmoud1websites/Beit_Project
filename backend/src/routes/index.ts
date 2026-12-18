import { Router } from 'express';
import { pool } from '../config/db.js';
import buildingRouter from './buildingRoutes.js';
import leaseRouter from './leaseRoutes.js';
import unitRouter from './unitRoutes.js';

const apiRouter = Router();

// Lightweight health check that verifies PostgreSQL connectivity.
apiRouter.get('/health', async (_req, res, next) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (err) {
    next(err);
  }
});

// Domain feature routers.
apiRouter.use('/buildings', buildingRouter);
apiRouter.use('/units', unitRouter);
apiRouter.use('/leases', leaseRouter);

export default apiRouter;
