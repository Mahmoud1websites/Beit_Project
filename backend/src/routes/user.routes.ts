import { Router } from "express";
import { validate } from "../middlewares/validate.js";
import { authenticate } from "../middlewares/authenticate.js";
import { authorize } from "../middlewares/authorize.js";
import {
  updateProfileSchema,
  createTechnicianSchema,
  updateTechnicianSchema,
  technicianStatusSchema,
} from "../validators/user.validator.js";
import * as userController from "../controllers/user.controller.js";

const router = Router();

router.put(
  "/me",
  authenticate,
  validate(updateProfileSchema),
  userController.updateMe
);

router.post(
  "/technicians",
  authenticate,
  authorize("landlord"),
  validate(createTechnicianSchema),
  userController.createTechnician
);

router.get(
  "/technicians",
  authenticate,
  authorize("landlord"),
  userController.listTechnicians
);

router.patch(
  "/technicians/:id",
  authenticate,
  authorize("landlord"),
  validate(updateTechnicianSchema),
  userController.updateTechnician
);

router.patch(
  "/technicians/:id/status",
  authenticate,
  authorize("landlord"),
  validate(technicianStatusSchema),
  userController.setTechnicianStatus
);

export default router;