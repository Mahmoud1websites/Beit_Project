import { Router } from "express";
import { authenticate } from "../middlewares/authenticate.js";
import { authorize } from "../middlewares/authorize.js";
import {
  validateParams,
  validateQuery,
} from "../middlewares/validate.js";
import * as technicianTicketController from "../controllers/technicianTicket.controller.js";
import {
  assignedJobsQuerySchema,
  technicianTicketIdParamsSchema,
} from "../validators/technicianTicket.validators.js";

const router = Router();

router.use(authenticate, authorize("technician"));

router.get(
  "/assigned",
  validateQuery(assignedJobsQuerySchema),
  technicianTicketController.listAssignedJobs
);
router.get(
  "/assigned/summary",
  technicianTicketController.getAssignedJobSummary
);
router.get(
  "/assigned/:id",
  validateParams(technicianTicketIdParamsSchema),
  technicianTicketController.getAssignedJobDetail
);

export default router;
