import { Router } from 'express';
import * as rentalRequestController from '../controllers/rentalRequest.controller.js';
import { authenticate } from '../middlewares/authenticate.js';
import { authorize } from '../middlewares/authorize.js';
import { validate, validateParams } from '../middlewares/validate.js';
import {
  simpleCreateRentalRequestSchema,
  rentalRequestIdParamsSchema,
} from '../validators/rentalRequestValidator.js';

const router = Router();

router.post(
  '/',
  authenticate,
  authorize('tenant'),
  validate(simpleCreateRentalRequestSchema),
  rentalRequestController.createRentalRequest
);
router.get(
  '/',
  authenticate,
  authorize('landlord'),
  rentalRequestController.listLandlordRentalRequests
);
router.patch(
  '/:id/reject',
  authenticate,
  authorize('landlord'),
  validateParams(rentalRequestIdParamsSchema),
  rentalRequestController.rejectRentalRequest
);

export default router;
