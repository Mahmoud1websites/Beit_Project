import { Router } from "express";
import { z } from "zod";
import { authenticate } from "../middlewares/authenticate.js";
import { authorize } from "../middlewares/authorize.js";
import { validate } from "../middlewares/validate.js";
import {
  getLateFeePolicy,
  updateLateFeePolicy,
  type LateFeePolicyInput,
} from "../repositories/lateFeePolicy.repository.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const lateFeePolicySchema = z
  .object({
    enabled: z.boolean(),
    feeType: z.enum(["percent", "fixed"]),
    amount: z.number().positive("The fee must be greater than 0").max(100000),
    graceDays: z.number().int().min(0).max(60, "Use 60 days or fewer"),
  })
  .refine((data) => data.feeType === "fixed" || data.amount <= 100, {
    message: "A percentage cannot be more than 100",
    path: ["amount"],
  });

const router = Router();

router.use(authenticate, authorize("landlord"));

router.get(
  "/",
  asyncHandler(async (req, res) => {
    res.json({ success: true, message: "OK", data: await getLateFeePolicy(req.user!.id) });
  })
);
router.put(
  "/",
  validate(lateFeePolicySchema),
  asyncHandler(async (req, res) => {
    const data = await updateLateFeePolicy(req.user!.id, req.body as LateFeePolicyInput);
    res.json({ success: true, message: "Late fee settings saved", data });
  })
);

export default router;
