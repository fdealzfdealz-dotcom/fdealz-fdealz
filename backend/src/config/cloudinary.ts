import { v2 as cloudinary } from "cloudinary";
import { AppError } from "../utils/AppError";
import { env } from "./env";

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    env.cloudinaryCloudName && env.cloudinaryApiKey && env.cloudinaryApiSecret
  );
}

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: env.cloudinaryCloudName,
    api_key: env.cloudinaryApiKey,
    api_secret: env.cloudinaryApiSecret,
  });
}

export async function uploadImageBufferToCloudinary(
  buffer: Buffer,
  folder = "electrical-ecommerce/categories",
  resourceType: "image" | "video" | "raw" | "auto" = "image"
): Promise<{ url: string; publicId: string }> {
  if (!isCloudinaryConfigured()) {
    throw new AppError(
      "Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET.",
      503,
      [{ message: "Cloudinary not configured", code: "CLOUDINARY_UNCONFIGURED" }]
    );
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: resourceType },
      (error, result) => {
        if (error || !result) {
          reject(
            new AppError("Failed to upload file to Cloudinary.", 502, [
              { message: error?.message ?? "Upload failed", code: "CLOUDINARY_ERROR" },
            ])
          );
          return;
        }
        resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );
    stream.end(buffer);
  });
}
