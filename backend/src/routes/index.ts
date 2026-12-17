import { Router } from 'express';
import { pool } from '../config/db.js';
import buildingRouter from './buildingRoutes.js';

const apiRouter = Router();

apiRouter.get('/health', async (_req, res, next) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch (err) {
    next(err);
  }
});

apiRouter.use('/buildings', buildingRouter);

export default apiRouter;
