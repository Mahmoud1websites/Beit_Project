import { Router } from 'express';
import {
  createUnit,
  deleteUnit,
  getUnits,
  updateUnit,
} from '../controllers/unitController.js';

// Unit CRUD routes mounted at `/api/units`.
const unitRouter = Router();

unitRouter.get('/', getUnits);
unitRouter.post('/', createUnit);
unitRouter.put('/:id', updateUnit);
unitRouter.patch('/:id', updateUnit);
unitRouter.delete('/:id', deleteUnit);

export default unitRouter;
