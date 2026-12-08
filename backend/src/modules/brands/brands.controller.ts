import type { NextFunction, Request, Response } from "express";
import { uploadImageBufferToCloudinary } from "../../config/cloudinary";
import { sendSuccess } from "../../utils/apiResponse";
import { AppError } from "../../utils/AppError";
import { brandService } from "./brands.service";
import type { ListBrandsQuery } from "./brands.types";

export const brandController = {
  async list(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await brandService.list(
        req.query as unknown as ListBrandsQuery
      );
      sendSuccess(res, result, "Brands fetched successfully");
    } catch (error) {
      next(error);
    }
  },

  async listPublic(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const result = await brandService.list({
        ...(req.query as unknown as ListBrandsQuery),
        isActive: true,
      });
      sendSuccess(res, result, "Brands fetched successfully");
    } catch (error) {
      next(error);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const brand = await brandService.getById(String(req.params.id));
      sendSuccess(res, brand, "Brand fetched successfully");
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
      const brand = await brandService.getBySlug(String(req.params.slug));
      sendSuccess(res, brand, "Brand fetched successfully");
    } catch (error) {
      next(error);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const brand = await brandService.create(req.body);
      sendSuccess(res, brand, "Brand created successfully", 201);
    } catch (error) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const brand = await brandService.update(String(req.params.id), req.body);
      sendSuccess(res, brand, "Brand updated successfully");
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
      const brand = await brandService.toggleStatus(
        String(req.params.id),
        req.body.isActive
      );
      sendSuccess(res, brand, "Brand status updated successfully");
    } catch (error) {
      next(error);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const brand = await brandService.remove(String(req.params.id));
      sendSuccess(res, brand, "Brand deleted successfully");
    } catch (error) {
      next(error);
    }
  },

  async uploadLogo(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.file) {
        throw new AppError("Brand logo file is required.", 400, [
          { field: "image", message: "No image uploaded", code: "FILE_REQUIRED" },
        ]);
      }
      const uploaded = await uploadImageBufferToCloudinary(
        req.file.buffer,
        "electrical-ecommerce/brands"
      );
      sendSuccess(res, uploaded, "Brand logo uploaded successfully", 201);
    } catch (error) {
      next(error);
    }
  },
};
