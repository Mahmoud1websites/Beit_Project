import { Router } from "express";
import { authenticate } from "../middlewares/authenticate.js";
import { authorize } from "../middlewares/authorize.js";
import { uploadTicketImages } from "../middlewares/uploadTicketImages.js";
import { validateParams } from "../middlewares/validate.js";
import { landlordTicketIdParamsSchema } from "../validators/landlordTicket.validators.js";
import * as tenantTicketController from "../controllers/tenantTicket.controller.js";

const router = Router();

router.use(authenticate, authorize("tenant"));
router.get("/options", tenantTicketController.getTenantTicketOptions);
router.get("/", tenantTicketController.listTenantTickets);
router.get(
  "/:id/history",
  validateParams(landlordTicketIdParamsSchema),
  tenantTicketController.getTenantTicketHistory
);
router.post("/", uploadTicketImages, tenantTicketController.createTenantTicket);

export default router;
