import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import multer from 'multer';
import { AppError } from '../utils/http.js';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const uploadDir = path.resolve(projectRoot, 'uploads');

mkdirSync(uploadDir, { recursive: true });

// Derive stored extensions from the validated MIME type instead of the
// original filename. This prevents an uploaded image from being served with a
// dangerous extension such as .html.
const extensionsByMime: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

export const photoUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => callback(null, uploadDir),
    filename: (_req, file, callback) => {
      callback(null, `${randomUUID()}${extensionsByMime[file.mimetype] ?? '.bin'}`);
    },
  }),
  fileFilter: (_req, file, callback) => {
    if (!extensionsByMime[file.mimetype]) {
      callback(new AppError(400, 'INVALID_FILE_TYPE', 'Only JPEG, PNG, WebP and GIF images are allowed'));
      return;
    }
    callback(null, true);
  },
  limits: { fileSize: 5 * 1024 * 1024, files: 1, fields: 2, parts: 3 },
}).single('photo');
