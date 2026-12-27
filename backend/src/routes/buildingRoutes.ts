import { Router } from 'express';
import {
  createBuilding,
  deleteBuilding,
  getBuildings,
  updateBuilding,
} from '../controllers/buildingController.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';
import { uploadBuildingImage } from '../middlewares/uploadBuildingImage.js';

const buildingRouter = Router();

buildingRouter.use(authenticate, authorize('landlord'));
buildingRouter.get('/', getBuildings);
buildingRouter.post('/', uploadBuildingImage, createBuilding);
buildingRouter.put('/:id', uploadBuildingImage, updateBuilding);
buildingRouter.patch('/:id', uploadBuildingImage, updateBuilding);
buildingRouter.delete('/:id', deleteBuilding);

export default buildingRouter;
