import { Router, type NextFunction, type Request, type Response } from "express";
import { prisma } from "../config/prisma";
import { sendSuccess } from "../utils/apiResponse";
import { AppError } from "../utils/AppError";

export const cmsRouter = Router();

cmsRouter.get("/", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const pages = await prisma.cMSPage.findMany({
      where: { isPublished: true },
      orderBy: { title: "asc" },
      select: {
        id: true,
        title: true,
        slug: true,
        excerpt: true,
        metaTitle: true,
        metaDescription: true,
        publishedAt: true,
        updatedAt: true,
      },
    });
    sendSuccess(res, pages, "CMS pages fetched");
  } catch (err) {
    next(err);
  }
});

cmsRouter.get("/settings/public", async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const settings = await prisma.storeSetting.findMany({
      where: {
        group: { in: ["seo", "homepage", "storefront", "general"] },
      },
      select: { key: true, value: true },
    });
    const map: Record<string, unknown> = {};
    for (const item of settings) {
      map[item.key] = item.value;
    }
    sendSuccess(res, map, "Public storefront settings fetched");
  } catch (err) {
    next(err);
  }
});

cmsRouter.get("/:slug", async (req: Request, res: Response, next: NextFunction) => {
  try {
    const slug = String(req.params.slug);
    const page = await prisma.cMSPage.findFirst({
      where: { slug, isPublished: true },
    });
    if (!page) {
      throw new AppError("CMS page not found.", 404);
    }
    sendSuccess(res, page, "CMS page fetched");
  } catch (err) {
    next(err);
  }
});
