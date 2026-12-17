import { Router } from 'express';
import {
  createBuilding,
  getBuildings,
} from '../controllers/buildingController.js';

const buildingRouter = Router();

buildingRouter.get('/', getBuildings);
buildingRouter.post('/', createBuilding);

export default buildingRouter;
