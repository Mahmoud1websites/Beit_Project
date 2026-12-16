import { Router } from "express";
import { validate } from "../middlewares/validate.js";
import { authenticate } from "../middlewares/authenticate.js";
import { registerSchema, loginSchema } from "../validators/auth.validator.js";
import * as authController from "../controllers/auth.controller.js";
import { authorize } from "../middlewares/authorize.js";

const router = Router();

router.post("/register", validate(registerSchema), authController.register);
router.post("/login", validate(loginSchema), authController.login);
router.get("/me", authenticate, authController.me);
router.get("/admin-test", authenticate, authorize("admin"), (_req, res) => {
    res.json({ success: true, message: "You are an admin" });
});
export default router;