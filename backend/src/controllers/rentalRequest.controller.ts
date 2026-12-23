import type { RequestHandler } from 'express';
import * as rentalRequestService from '../services/rentalRequest.service.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createRentalRequest: RequestHandler = asyncHandler(
  async (req, res) => {
    const data = await rentalRequestService.createRentalRequest(
      req.user!.id,
      req.body.unitId
    );
    res.status(201).json({
      success: true,
      message: 'Rental request submitted',
      data,
    });
  }
);

export const listLandlordRentalRequests: RequestHandler = asyncHandler(
  async (req, res) => {
    const items = await rentalRequestService.listLandlordRentalRequests(
      req.user!.id
    );
    res.status(200).json({
      success: true,
      message: 'OK',
      data: { items },
    });
  }
);

export const rejectRentalRequest: RequestHandler = asyncHandler(
  async (req, res) => {
    await rentalRequestService.rejectRentalRequest(
      req.user!.id,
      String(req.params.id)
    );
    res.status(200).json({
      success: true,
      message: 'Rental request rejected',
      data: { id: String(req.params.id) },
    });
  }
);
