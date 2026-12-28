import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import multer from 'multer';
import type { RequestHandler } from 'express';
import { AppError } from '../utils/AppError.js';

const buildingUploadDir = path.resolve(process.cwd(), 'uploads', 'buildings');
fs.mkdirSync(buildingUploadDir, { recursive: true });

const extensions: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};
const acceptedExtensions: Record<string, readonly string[]> = {
  'image/jpeg': ['.jpg', '.jpeg'],
  'image/png': ['.png'],
  'image/webp': ['.webp'],
};

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) =>
      callback(null, buildingUploadDir),
    filename: (_req, file, callback) =>
      callback(null, `${randomUUID()}${extensions[file.mimetype] ?? ''}`),
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (!acceptedExtensions[file.mimetype]?.includes(extension)) {
      callback(new AppError('Upload a JPEG, PNG, or WebP image', 400));
      return;
    }
    callback(null, true);
  },
}).single('image');

export const uploadBuildingImage: RequestHandler = (req, res, next) => {
  upload(req, res, (error: unknown) => {
    if (error instanceof multer.MulterError) {
      next(
        new AppError(
          error.code === 'LIMIT_FILE_SIZE'
            ? 'Building images must be 5 MB or smaller'
            : error.message,
          error.code === 'LIMIT_FILE_SIZE' ? 413 : 400
        )
      );
      return;
    }
    if (error) {
      next(error);
      return;
    }
    next();
  });
};
