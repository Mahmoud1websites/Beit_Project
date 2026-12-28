import { Router } from "express";
import { authenticate } from "../middlewares/authenticate.js";
import { authorize } from "../middlewares/authorize.js";
import { uploadTicketImages } from "../middlewares/uploadTicketImages.js";
import { validate, validateParams } from "../middlewares/validate.js";
import * as landlordTicketController from "../controllers/landlordTicket.controller.js";
import {
  assignLandlordTicketSchema,
  landlordTicketIdParamsSchema,
} from "../validators/landlordTicket.validators.js";

const router = Router();

router.use(authenticate, authorize("landlord"));

router.get("/options", landlordTicketController.getLandlordTicketOptions);
router.get("/", landlordTicketController.listLandlordTickets);
router.post("/", uploadTicketImages, landlordTicketController.createLandlordTicket);
router.get(
  "/:id/history",
  validateParams(landlordTicketIdParamsSchema),
  landlordTicketController.getLandlordTicketHistory
);
router.patch(
  "/:id/assignment",
  validateParams(landlordTicketIdParamsSchema),
  validate(assignLandlordTicketSchema),
  landlordTicketController.assignLandlordTicket
);

export default router;
