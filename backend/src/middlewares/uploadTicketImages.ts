import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import multer from "multer";
import type { RequestHandler } from "express";
import { AppError } from "../utils/AppError.js";

const ticketUploadDir = path.resolve(process.cwd(), "uploads", "tickets");
fs.mkdirSync(ticketUploadDir, { recursive: true });

const imageExtensions: Record<string, string> = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};
const acceptedImageExtensions: Record<string, readonly string[]> = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
};

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, ticketUploadDir),
    filename: (_req, file, callback) => {
      callback(null, `${randomUUID()}${imageExtensions[file.mimetype] ?? ""}`);
    },
  }),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 5,
  },
  fileFilter: (_req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase();
    if (!acceptedImageExtensions[file.mimetype]?.includes(extension)) {
      callback(
        new AppError("Upload JPEG, PNG, or WebP image files only", 400)
      );
      return;
    }
    callback(null, true);
  },
}).array("images", 5);

export const uploadTicketImages: RequestHandler = (req, res, next) => {
  upload(req, res, (error: unknown) => {
    if (error instanceof multer.MulterError) {
      const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
      next(new AppError(error.message, status));
      return;
    }
    if (error) {
      next(error);
      return;
    }
    next();
  });
};

export async function removeTicketUploads(
  files: Express.Multer.File[]
): Promise<void> {
  for (const file of files) {
    try {
      await fs.promises.unlink(file.path);
    } catch (error) {
      if (
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === "ENOENT"
      ) {
        continue;
      }
      throw error;
    }
  }
}
