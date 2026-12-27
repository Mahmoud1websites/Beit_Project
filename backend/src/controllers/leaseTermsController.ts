import fs from 'node:fs/promises';
import type { RequestHandler } from 'express';
import {
  deleteLeaseTerms,
  findLeaseTerms,
  saveLeaseTerms,
} from '../repositories/leaseTermsRepository.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import {
  leaseIdParamSchema,
  saveLeaseTermsSchema,
} from '../validators/leaseValidator.js';

/** Handles `GET /api/lease-terms`. */
export const getLeaseTerms: RequestHandler = asyncHandler(async (req, res) => {
  res.json({ data: await findLeaseTerms(req.user!.id) });
});

/** Handles `PUT /api/lease-terms` for a whole building or one unit. */
export const putLeaseTerms: RequestHandler = asyncHandler(async (req, res) => {
  const file = req.file;
  try {
    const parsed = saveLeaseTermsSchema.safeParse(req.body);
    if (!parsed.success) {
      if (file) await fs.unlink(file.path).catch(() => undefined);
      res.status(400).json({
        error: 'Validation failed',
        details: parsed.error.flatten().fieldErrors,
      });
      return;
    }
    const terms = await saveLeaseTerms(req.user!.id, {
      ...parsed.data,
      documentUrl: file ? `/uploads/leases/${file.filename}` : null,
      documentName: file ? file.originalname : null,
    });
    res.json({ data: terms });
  } catch (err) {
    if (file) await fs.unlink(file.path).catch(() => undefined);
    throw err;
  }
});

/** Handles `DELETE /api/lease-terms/:id`. */
export const removeLeaseTerms: RequestHandler = asyncHandler(async (req, res) => {
  const params = leaseIdParamSchema.safeParse(req.params);
  if (!params.success || !(await deleteLeaseTerms(req.user!.id, params.data.id))) {
    res.status(404).json({ error: 'Lease terms not found' });
    return;
  }
  res.status(204).send();
});
