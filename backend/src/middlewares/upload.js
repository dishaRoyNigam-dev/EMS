import multer from 'multer';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';
import ApiError from '../utils/ApiError.js';
import env from '../config/env.js';

export const TASK_UPLOAD_DIR = path.resolve(env.UPLOAD_DIR, 'tasks');
fs.mkdirSync(TASK_UPLOAD_DIR, { recursive: true });

// ext → allowed mime types (both must match; the client-supplied extension alone is not trusted)
const ALLOWED = {
  '.pdf': ['application/pdf'],
  '.doc': ['application/msword'],
  '.docx': ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  '.png': ['image/png'],
  '.jpg': ['image/jpeg'],
  '.jpeg': ['image/jpeg'],
  '.zip': ['application/zip', 'application/x-zip-compressed'],
};

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, TASK_UPLOAD_DIR),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `task-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`);
  },
});

const fileFilter = (req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  if (ALLOWED[ext]?.includes(file.mimetype)) return cb(null, true);
  cb(new ApiError(400, 'Only pdf, doc, docx, png, jpg, jpeg, zip files are allowed'));
};

export const uploadTaskFiles = multer({
  storage,
  fileFilter,
  limits: { fileSize: 10 * 1024 * 1024, files: 5 },
}).array('files', 5);

export const STORED_NAME_RE = /^task-\d+-[a-f0-9]{12}\.[a-z]+$/;

export const removeFiles = async (names = []) =>
  Promise.all(
    names
      .filter((n) => STORED_NAME_RE.test(n))
      .map((n) => fs.promises.unlink(path.join(TASK_UPLOAD_DIR, n)).catch(() => {}))
  );
