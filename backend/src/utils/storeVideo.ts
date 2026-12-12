import {
  isCloudinaryConfigured,
  uploadImageBufferToCloudinary,
} from "../config/cloudinary";
import { env } from "../config/env";
import { prisma } from "../config/prisma";

/** Small enough for any MySQL packet limit, and cheap to serve by byte range. */
export const VIDEO_CHUNK_BYTES = 1024 * 1024;

const UNUSED_AFTER_MS = 24 * 60 * 60 * 1000;

/** Checks the file's own signature, since the browser only reports its extension. */
export function isPlayableVideo(buffer: Buffer, mimeType: string): boolean {
  if (mimeType === "video/mp4") {
    return buffer.toString("latin1", 4, 8) === "ftyp";
  }
  return buffer.length > 4 && buffer.readUInt32BE(0) === 0x1a45dfa3;
}

/**
 * Saves an admin-uploaded video to Cloudinary when it is configured, otherwise
 * to the database in chunks, where it survives redeploys.
 */
export async function storeVideo(
  file: { buffer: Buffer; mimetype: string },
  folder: string
): Promise<{ url: string; publicId: string }> {
  if (isCloudinaryConfigured()) {
    return uploadImageBufferToCloudinary(file.buffer, folder, "video");
  }

  await deleteUnusedVideos();

  const { id } = await prisma.mediaAsset.create({
    data: {
      mimeType: file.mimetype,
      data: new Uint8Array(0),
      size: file.buffer.length,
    },
    select: { id: true },
  });
  try {
    for (
      let position = 0;
      position * VIDEO_CHUNK_BYTES < file.buffer.length;
      position++
    ) {
      const start = position * VIDEO_CHUNK_BYTES;
      await prisma.mediaChunk.create({
        data: {
          assetId: id,
          position,
          data: new Uint8Array(
            file.buffer.subarray(start, start + VIDEO_CHUNK_BYTES)
          ),
        },
        select: { position: true },
      });
    }
  } catch (error) {
    await prisma.mediaAsset.delete({ where: { id } }).catch(() => {});
    throw error;
  }
  return { url: `${env.apiPrefix}/media/${id}`, publicId: id };
}

/**
 * Frees the space of uploaded videos no product uses any more. Recent uploads
 * are kept, because their product form may not have been saved yet.
 */
export async function deleteUnusedVideos(): Promise<void> {
  const [uploads, used] = await Promise.all([
    prisma.mediaAsset.findMany({
      where: {
        mimeType: { startsWith: "video/" },
        createdAt: { lt: new Date(Date.now() - UNUSED_AFTER_MS) },
      },
      select: { id: true },
    }),
    prisma.productVideo.findMany({ select: { url: true } }),
  ]);
  const unused = uploads
    .map(({ id }) => id)
    .filter((id) => !used.some(({ url }) => url.includes(id)));
  if (unused.length > 0) {
    await prisma.mediaAsset.deleteMany({ where: { id: { in: unused } } });
  }
}
