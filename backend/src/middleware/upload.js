import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import multer from "multer";
import { AppError } from "../utils/appError.js";
import { UPLOAD_ROOT } from "../config/config.js";

const IMAGE_TYPES = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
};

const DOCUMENT_TYPES = {
  ...IMAGE_TYPES,
  "application/pdf": ".pdf",
};

function createUploader({ folder, types, maxSize, field, errorMessage }) {
  const directory = path.join(UPLOAD_ROOT, folder);
  fs.mkdirSync(directory, { recursive: true });

  const upload = multer({
    storage: multer.diskStorage({
      destination: directory,
      filename: (req, file, cb) => {
        cb(null, crypto.randomUUID() + types[file.mimetype]);
      },
    }),
    limits: { fileSize: maxSize, files: 1 },
    fileFilter: (req, file, cb) => {
      if (!types[file.mimetype]) {
        return cb(new AppError(errorMessage, 400));
      }
      cb(null, true);
    },
  });

  return upload.single(field);
}

export const uploadAvatar = createUploader({
  folder: "avatars",
  types: IMAGE_TYPES,
  maxSize: 2 * 1024 * 1024,
  field: "avatar",
  errorMessage: "Profile picture must be a JPG, PNG, or WebP image",
});

export const uploadProductImage = createUploader({
  folder: "products",
  types: IMAGE_TYPES,
  maxSize: 5 * 1024 * 1024,
  field: "image",
  errorMessage: "Product image must be a JPG, PNG, or WebP image",
});

export const uploadPurchaseBill = createUploader({
  folder: "documents",
  types: DOCUMENT_TYPES,
  maxSize: 5 * 1024 * 1024,
  field: "billFile",
  errorMessage: "Purchase bill must be a JPG, PNG, WebP image, or PDF document",
});
