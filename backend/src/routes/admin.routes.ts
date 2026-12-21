import { Router } from "express";
import { validate } from "../middlewares/validate.js";
import { authenticate } from "../middlewares/authenticate.js";
import { authorize } from "../middlewares/authorize.js";
import {
  verifyLandlordSchema,
  landlordStatusSchema,
} from "../validators/user.validator.js";
import * as adminController from "../controllers/admin.controller.js";

const router = Router();

// Every route in this file is for admins only
router.use(authenticate, authorize("admin"));

router.get("/landlords", adminController.listLandlords);
router.get("/landlords/:id", adminController.getLandlordById);
router.patch(
  "/landlords/:id/verify",
  validate(verifyLandlordSchema),
  adminController.verifyLandlord
);
router.patch(
  "/landlords/:id/status",
  validate(landlordStatusSchema),
  adminController.setLandlordStatus
);

export default router;