import {
  isCloudinaryConfigured,
  uploadImageBufferToCloudinary,
} from "../config/cloudinary";
import { env } from "../config/env";
import { prisma } from "../config/prisma";

/**
 * Saves an admin-uploaded image to Cloudinary when it is configured, otherwise
 * to the database, where it survives redeploys.
 */
export async function storeImage(
  file: { buffer: Buffer; mimetype: string },
  folder?: string
): Promise<{ url: string; publicId: string }> {
  if (isCloudinaryConfigured()) {
    return uploadImageBufferToCloudinary(file.buffer, folder);
  }
  const { id } = await prisma.mediaAsset.create({
    data: { mimeType: file.mimetype, data: new Uint8Array(file.buffer) },
    select: { id: true },
  });
  return { url: `${env.apiPrefix}/media/${id}`, publicId: id };
}
