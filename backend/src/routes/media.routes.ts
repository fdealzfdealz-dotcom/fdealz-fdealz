import { Readable } from "stream";
import { pipeline } from "stream/promises";
import { Router } from "express";
import { prisma } from "../config/prisma";
import { AppError } from "../utils/AppError";
import { VIDEO_CHUNK_BYTES } from "../utils/storeVideo";
import {
  cacheGet,
  cacheSet,
  isWatermarkableSource,
  loadSourceImage,
  removeSolidBackground,
  watermark,
} from "../utils/watermark";

const mediaRouter = Router();

/** Reads bytes start..end (inclusive) of a stored video, one chunk at a time. */
async function* readVideo(assetId: string, start: number, end: number) {
  const last = Math.floor(end / VIDEO_CHUNK_BYTES);
  for (
    let position = Math.floor(start / VIDEO_CHUNK_BYTES);
    position <= last;
    position++
  ) {
    const chunk = await prisma.mediaChunk.findUniqueOrThrow({
      where: { assetId_position: { assetId, position } },
      select: { data: true },
    });
    const offset = position * VIDEO_CHUNK_BYTES;
    yield Buffer.from(chunk.data).subarray(
      Math.max(0, start - offset),
      end - offset + 1
    );
  }
}

/** Watermarks being made right now, so one photo is not made twice at once. */
const inFlight = new Map<string, Promise<{ body: Buffer; type: string } | null>>();

/**
 * A product photo with the FDealz watermark: /media/wm?src=/images/products/x.png
 * (also uploaded photos and allowed linked photos). Cached by browsers for a week.
 */
mediaRouter.get("/wm", async (req, res, next) => {
  try {
    const src = typeof req.query.src === "string" ? req.query.src : "";
    if (!src || src.length > 2000 || !isWatermarkableSource(src)) {
      throw new AppError("Image not found.", 404);
    }

    let result = cacheGet(src);
    if (!result) {
      let job = inFlight.get(src);
      if (!job) {
        job = (async () => {
          const original = await loadSourceImage(src);
          if (!original) return null;
          const marked = await watermark(original).catch((err) => {
            console.warn("[watermark] failed for", src, err?.message ?? err);
            return null;
          });
          // Without a watermark (image library missing), the original is shown
          return marked ?? { body: original, type: "application/octet-stream" };
        })();
        inFlight.set(src, job);
        job.finally(() => inFlight.delete(src)).catch(() => undefined);
      }
      const made = await job;
      if (!made) throw new AppError("Image not found.", 404);
      result = made;
      if (made.type !== "application/octet-stream") cacheSet(src, made);
    }

    res.set({
      "Content-Type": result.type === "application/octet-stream" ? "image/*" : result.type,
      "Cache-Control": "public, max-age=604800",
      "Cross-Origin-Resource-Policy": "cross-origin",
    });
    res.send(result.body);
  } catch (error) {
    next(error);
  }
});

/**
 * Product photo with solid/studio background removed for the Hero Showcase:
 * /media/cutout?src=...
 */
mediaRouter.get("/cutout", async (req, res, next) => {
  try {
    const src = typeof req.query.src === "string" ? req.query.src : "";
    if (!src || src.length > 2000 || !isWatermarkableSource(src)) {
      throw new AppError("Image not found.", 404);
    }

    const cacheKey = `cutout:${src}`;
    let result = cacheGet(cacheKey);
    if (!result) {
      let job = inFlight.get(cacheKey);
      if (!job) {
        job = (async () => {
          const original = await loadSourceImage(src);
          if (!original) return null;
          const cut = await removeSolidBackground(original).catch((err) => {
            console.warn("[cutout] failed for", src, err?.message ?? err);
            return null;
          });
          return cut ?? { body: original, type: "application/octet-stream" };
        })();
        inFlight.set(cacheKey, job);
        job.finally(() => inFlight.delete(cacheKey)).catch(() => undefined);
      }
      const made = await job;
      if (!made) throw new AppError("Image not found.", 404);
      result = made;
      if (made.type !== "application/octet-stream") cacheSet(cacheKey, made);
    }

    res.set({
      "Content-Type":
        result.type === "application/octet-stream" ? "image/*" : result.type,
      "Cache-Control": "public, max-age=604800",
      "Cross-Origin-Resource-Policy": "cross-origin",
    });
    res.send(result.body);
  } catch (error) {
    next(error);
  }
});

mediaRouter.get("/:id", async (req, res, next) => {
  try {
    const asset = await prisma.mediaAsset.findUnique({
      where: { id: req.params.id },
    });
    if (!asset) {
      throw new AppError("Media not found.", 404);
    }
    // Every upload gets a new id, so a stored file never changes
    res.set({
      "Content-Type": asset.mimeType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "Cross-Origin-Resource-Policy": "cross-origin",
    });

    if (asset.size === null) {
      res.send(Buffer.from(asset.data));
      return;
    }

    // Browsers ask for parts of a video; Safari does not play it otherwise
    res.set("Accept-Ranges", "bytes");
    const ranges = req.range(asset.size, { combine: true });
    if (ranges === -1) {
      res.set({
        "Content-Range": `bytes */${asset.size}`,
        "Cache-Control": "no-store",
      });
      res.status(416).end();
      return;
    }
    let start = 0;
    let end = asset.size - 1;
    if (Array.isArray(ranges) && ranges.type === "bytes" && ranges.length === 1) {
      ({ start, end } = ranges[0]);
      res.status(206).set("Content-Range", `bytes ${start}-${end}/${asset.size}`);
    }
    res.set("Content-Length", String(end - start + 1));
    if (req.method === "HEAD") {
      res.end();
      return;
    }
    await pipeline(Readable.from(readVideo(asset.id, start, end)), res);
  } catch (error) {
    // The viewer closing the page or seeking ends a video request early
    if (res.headersSent || res.destroyed) {
      res.destroy();
      return;
    }
    next(error);
  }
});

export { mediaRouter };
