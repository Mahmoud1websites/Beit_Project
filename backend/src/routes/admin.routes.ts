import { Router } from "express";
import { validate } from "../middlewares/validate.js";
import { authenticate } from "../middlewares/authenticate.js";
import { authorize } from "../middlewares/authorize.js";
import {
  verifyLandlordSchema,
  landlordStatusSchema,
} from "../validators/user.validator.js";
import {
  createCategorySchema,
  updateCategorySchema,
} from "../validators/category.validator.js";
import * as adminController from "../controllers/admin.controller.js";
import * as categoryController from "../controllers/category.controller.js";
import * as statsController from "../controllers/stats.controller.js";

const router = Router();

// Every route in this file is for admins only
router.use(authenticate, authorize("admin"));

router.get("/stats", statsController.getAdminStats);

router.get("/landlords", adminController.listLandlords);
router.get("/landlords/history", adminController.listLandlordActivity);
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

router.get("/categories", categoryController.listCategories);
router.post(
  "/categories",
  validate(createCategorySchema),
  categoryController.createCategory
);
router.patch(
  "/categories/:id",
  validate(updateCategorySchema),
  categoryController.updateCategory
);
router.delete("/categories/:id", categoryController.deleteCategory);

export default router;