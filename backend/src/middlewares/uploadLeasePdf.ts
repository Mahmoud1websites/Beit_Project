import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';

// Store uploaded contract PDFs inside `backend/uploads/leases/` (created automatically if missing).
const leaseUploadDir = path.resolve(process.cwd(), 'uploads', 'leases');
fs.mkdirSync(leaseUploadDir, { recursive: true });

// Sanitize original filename and prefix with timestamp to avoid collisions across leases.
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, leaseUploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase() || '.pdf';
    const base = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .slice(0, 48);
    cb(null, `${Date.now()}-${base || 'lease'}${ext}`);
  },
});

/** Multer middleware accepting a single optional PDF lease document up to 10 MB. */
export const uploadLeasePdf = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    // Allow either PDF MIME type or `.pdf` extension for cross-browser compatibility.
    const isPdf =
      file.mimetype === 'application/pdf' ||
      file.originalname.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      cb(new Error('Only PDF files are allowed for lease contracts'));
      return;
    }
    cb(null, true);
  },
});
