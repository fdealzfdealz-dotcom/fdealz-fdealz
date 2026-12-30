import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/apiResponse";
import { AppError } from "../../utils/AppError";
import { storeImage } from "../../utils/storeImage";
import { categoryService } from "./categories.service";
import type { ListCategoriesQuery } from "./categories.types";

export const categoryController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await categoryService.list(
        req.query as unknown as ListCategoriesQuery
      );
      sendSuccess(res, result, "Categories fetched successfully");
    } catch (error) {
      next(error);
    }
  },

  async getAdminTree(
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const tree = await categoryService.getTree(false);
      sendSuccess(res, tree, "Admin category tree fetched successfully");
    } catch (error) {
      next(error);
    }
  },

  async getCustomerTree(
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const tree = await categoryService.getTree(true);
      sendSuccess(res, tree, "Category tree fetched successfully");
    } catch (error) {
      next(error);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const category = await categoryService.getById(String(req.params.id));
      sendSuccess(res, category, "Category fetched successfully");
    } catch (error) {
      next(error);
    }
  },

  async getBySlug(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const result = await categoryService.getBySlugForCustomer(
        String(req.params.slug)
      );
      sendSuccess(res, result, "Category fetched successfully");
    } catch (error) {
      next(error);
    }
  },

  async getChildrenBySlug(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const children = await categoryService.getChildrenBySlug(
        String(req.params.slug)
      );
      sendSuccess(res, children, "Child categories fetched successfully");
    } catch (error) {
      next(error);
    }
  },

  async getProductsBySlug(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const result = await categoryService.getProductsBySlug(
        String(req.params.slug),
        req.query as { page?: number; limit?: number; search?: string }
      );
      sendSuccess(res, result, "Category products fetched successfully");
    } catch (error) {
      next(error);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const category = await categoryService.create(req.body);
      sendSuccess(res, category, "Category created successfully", 201);
    } catch (error) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const category = await categoryService.update(
        String(req.params.id),
        req.body
      );
      sendSuccess(res, category, "Category updated successfully");
    } catch (error) {
      next(error);
    }
  },

  async toggleStatus(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const category = await categoryService.toggleStatus(
        String(req.params.id),
        req.body.isActive
      );
      sendSuccess(res, category, "Category status updated successfully");
    } catch (error) {
      next(error);
    }
  },

  async reorder(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const category = await categoryService.reorder(
        String(req.params.id),
        req.body
      );
      sendSuccess(res, category, "Category reordered successfully");
    } catch (error) {
      next(error);
    }
  },

  async move(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const category = await categoryService.move(
        String(req.params.id),
        req.body
      );
      sendSuccess(res, category, "Category moved successfully");
    } catch (error) {
      next(error);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const reassignTo =
        typeof req.query.reassignTo === "string" && req.query.reassignTo
          ? req.query.reassignTo
          : undefined;
      const category = await categoryService.remove(
        String(req.params.id),
        reassignTo
      );
      sendSuccess(res, category, "Category deleted successfully");
    } catch (error) {
      next(error);
    }
  },

  async uploadImage(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.file) {
        throw new AppError("Image file is required.", 400, [
          { field: "image", message: "No image uploaded", code: "FILE_REQUIRED" },
        ]);
      }

      const uploaded = await storeImage(req.file);
      sendSuccess(res, uploaded, "Category image uploaded successfully", 201);
    } catch (error) {
      next(error);
    }
  },
};
