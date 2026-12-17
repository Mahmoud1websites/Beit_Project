import { Router } from "express";
import { validate } from "../middlewares/validate.js";
import { authenticate } from "../middlewares/authenticate.js";
import { updateProfileSchema } from "../validators/user.validator.js";
import * as userController from "../controllers/user.controller.js";

const router = Router();

router.put(
  "/me",
  authenticate,
  validate(updateProfileSchema),
  userController.updateMe
);

export default router;