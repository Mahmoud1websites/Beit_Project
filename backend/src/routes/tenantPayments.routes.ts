import { Router } from "express";
import { authenticate } from "../middlewares/authenticate.js";
import { authorize } from "../middlewares/authorize.js";
import { syncBilling } from "../repositories/billingRepository.js";
import {
  findTenantBills,
  findTenantPayments,
} from "../repositories/tenantPayments.repository.js";
import { asyncHandler } from "../utils/asyncHandler.js";

const router = Router();

// GET /api/tenant/payments: what the tenant owes and what they have paid
router.get(
  "/",
  authenticate,
  authorize("tenant"),
  asyncHandler(async (req, res) => {
    await syncBilling();
    const [bills, payments] = await Promise.all([
      findTenantBills(req.user!.id),
      findTenantPayments(req.user!.id),
    ]);
    res.json({ success: true, message: "OK", data: { bills, payments } });
  })
);

export default router;
