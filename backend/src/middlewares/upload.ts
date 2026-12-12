import multer from "multer";
import { AppError } from "../utils/AppError";

const ALLOWED_IMAGE_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
]);

const ALLOWED_VIDEO_MIME_TYPES = new Set(["video/mp4", "video/webm"]);

const ALLOWED_DOC_MIME_TYPES = new Set([
  "application/pdf",
  "text/plain",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

export const uploadCategoryImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (!ALLOWED_IMAGE_MIME_TYPES.has(file.mimetype)) {
      callback(
        new AppError(
          "Unsupported image format. Allowed: JPEG, PNG, WebP, AVIF.",
          400,
          [{ field: "image", message: "Invalid image MIME type", code: "INVALID_FILE_TYPE" }]
        )
      );
      return;
    }
    callback(null, true);
  },
});

export const uploadProductVideo = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 50 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, callback) => {
    if (!ALLOWED_VIDEO_MIME_TYPES.has(file.mimetype)) {
      callback(
        new AppError("Unsupported video format. Allowed: MP4, WebM.", 400, [
          { field: "video", message: "Invalid video MIME type", code: "INVALID_FILE_TYPE" },
        ])
      );
      return;
    }
    callback(null, true);
  },
});

export const uploadProductDocument = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (!ALLOWED_DOC_MIME_TYPES.has(file.mimetype)) {
      callback(
        new AppError(
          "Unsupported document format. Allowed: PDF, TXT, DOC, DOCX.",
          400,
          [{ field: "document", message: "Invalid document MIME type", code: "INVALID_FILE_TYPE" }]
        )
      );
      return;
    }
    callback(null, true);
  },
});
