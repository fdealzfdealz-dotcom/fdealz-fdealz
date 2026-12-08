import { Router, type NextFunction, type Request, type Response } from "express";
import { prisma } from "../config/prisma";
import { sendSuccess } from "../utils/apiResponse";

const bannersRouter = Router();

bannersRouter.get("/", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const placement = typeof req.query.placement === "string" ? req.query.placement : undefined;
    const now = new Date();

    const banners = await prisma.banner.findMany({
      where: {
        isActive: true,
        ...(placement ? { placement } : {}),
        AND: [
          { OR: [{ startsAt: null }, { startsAt: { lte: now } }] },
          { OR: [{ endsAt: null }, { endsAt: { gte: now } }] },
        ],
      },
      orderBy: { sortOrder: "asc" },
    });

    sendSuccess(res, banners, "Banners fetched successfully");
  } catch (error) {
    next(error);
  }
});

export { bannersRouter };
