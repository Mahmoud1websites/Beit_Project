import { Router } from 'express';
import {
  createBuilding,
  deleteBuilding,
  getBuildings,
  updateBuilding,
} from '../controllers/buildingController.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';

const buildingRouter = Router();

buildingRouter.use(authenticate, authorize('landlord'));
buildingRouter.get('/', getBuildings);
buildingRouter.post('/', createBuilding);
buildingRouter.put('/:id', updateBuilding);
buildingRouter.patch('/:id', updateBuilding);
buildingRouter.delete('/:id', deleteBuilding);

export default buildingRouter;
