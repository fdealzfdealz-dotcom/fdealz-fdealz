import { Router } from "express";
import { prisma } from "../config/prisma";
import { AppError } from "../utils/AppError";

const mediaRouter = Router();

mediaRouter.get("/:id", async (req, res, next) => {
  try {
    const asset = await prisma.mediaAsset.findUnique({
      where: { id: req.params.id },
    });
    if (!asset) {
      throw new AppError("Image not found.", 404);
    }
    // Every upload gets a new id, so a stored image never changes
    res.set({
      "Content-Type": asset.mimeType,
      "Cache-Control": "public, max-age=31536000, immutable",
      "Cross-Origin-Resource-Policy": "cross-origin",
    });
    res.send(Buffer.from(asset.data));
  } catch (error) {
    next(error);
  }
});

export { mediaRouter };
