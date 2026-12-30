import type { NextFunction, Request, Response } from "express";
import { uploadImageBufferToCloudinary } from "../../config/cloudinary";
import { sendSuccess } from "../../utils/apiResponse";
import { AppError } from "../../utils/AppError";
import { storeImage } from "../../utils/storeImage";
import { isPlayableVideo, storeVideo } from "../../utils/storeVideo";
import { productService } from "./products.service";
import type { ListProductsQuery } from "./products.types";

export const productController = {

  async listAdmin(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const result = await productService.list(
        req.query as unknown as ListProductsQuery,
        false
      );
      sendSuccess(res, result, "Products fetched successfully");
    } catch (error) {
      next(error);
    }
  },

  async checkSku(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const sku = String(req.query.sku ?? "").trim();
      const productId = req.query.productId ? String(req.query.productId) : undefined;
      if (!sku) {
        sendSuccess(res, { available: true }, "SKU checked");
        return;
      }
      sendSuccess(res, await productService.checkSku(sku, productId), "SKU checked");
    } catch (error) {
      next(error);
    }
  },

  async getNextSkus(
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const skus = await productService.getNextSkus();
      sendSuccess(res, skus, "Next SKUs fetched successfully");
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
      const result = await productService.list(
        req.query as unknown as ListProductsQuery,
        true
      );
      sendSuccess(res, result, "Products fetched successfully");
    } catch (error) {
      next(error);
    }
  },

  async getFeatured(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const limit = Number(req.query.limit ?? 12);
      const items = await productService.getFeatured(
        Number.isFinite(limit) && limit > 0 ? Math.min(limit, 50) : 12
      );
      sendSuccess(res, items, "Featured products fetched successfully");
    } catch (error) {
      next(error);
    }
  },

  async compare(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const ids = (req.query.ids as unknown as string[]) ?? [];
      const items = await productService.compareProducts(ids);
      sendSuccess(res, items, "Product comparison fetched successfully");
    } catch (error) {
      next(error);
    }
  },

  async getById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const product = await productService.getById(String(req.params.id));
      sendSuccess(res, product, "Product fetched successfully");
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
      const product = await productService.getBySlugForCustomer(
        String(req.params.slug)
      );
      sendSuccess(res, product, "Product fetched successfully");
    } catch (error) {
      next(error);
    }
  },

  async getRelated(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const items = await productService.getRelatedBySlug(
        String(req.params.slug)
      );
      sendSuccess(res, items, "Related products fetched successfully");
    } catch (error) {
      next(error);
    }
  },

  async create(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const product = await productService.create(req.body);
      sendSuccess(res, product, "Product created successfully", 201);
    } catch (error) {
      next(error);
    }
  },

  async update(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const product = await productService.update(
        String(req.params.id),
        req.body
      );
      sendSuccess(res, product, "Product updated successfully");
    } catch (error) {
      next(error);
    }
  },

  async remove(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const product = await productService.remove(String(req.params.id));
      sendSuccess(res, product, "Product deleted successfully");
    } catch (error) {
      next(error);
    }
  },

  async updateStatus(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const product = await productService.updateStatus(
        String(req.params.id),
        req.body.status
      );
      sendSuccess(res, product, "Product status updated successfully");
    } catch (error) {
      next(error);
    }
  },

  async reorderImages(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const product = await productService.reorderImages(
        String(req.params.id),
        req.body.orderedImageIds
      );
      sendSuccess(res, product, "Product images reordered successfully");
    } catch (error) {
      next(error);
    }
  },

  async deleteImage(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const deleted = await productService.deleteImage(
        String(req.params.id),
        String(req.params.imageId)
      );
      sendSuccess(res, deleted, "Product image deleted successfully");
    } catch (error) {
      next(error);
    }
  },

  async bulkImport(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const result = await productService.bulkImport(req.body.products);
      sendSuccess(res, result, "Bulk import completed", 201);
    } catch (error) {
      next(error);
    }
  },

  async bulkExport(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const format =
        req.query.format === "csv" || req.query.format === "xlsx"
          ? req.query.format
          : "json";
      const result = await productService.bulkExport(
        req.query as unknown as ListProductsQuery,
        format
      );
      if (format === "csv" || format === "xlsx") {
        const file = result as {
          content: string;
          contentType: string;
          filename: string;
        };
        res.setHeader("Content-Type", file.contentType);
        res.setHeader(
          "Content-Disposition",
          `attachment; filename="${file.filename}"`
        );
        res.status(200).send(file.content);
        return;
      }
      sendSuccess(res, result, "Bulk export generated successfully");
    } catch (error) {
      next(error);
    }
  },

  async duplicate(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const product = await productService.duplicate(String(req.params.id));
      sendSuccess(res, product, "Product duplicated successfully", 201);
    } catch (error) {
      next(error);
    }
  },

  async bulkUpdate(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const result = await productService.bulkUpdate(req.body);
      sendSuccess(res, result, "Bulk product update completed");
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
      const uploaded = await storeImage(
        req.file,
        "electrical-ecommerce/products/images"
      );
      sendSuccess(res, uploaded, "Product image uploaded successfully", 201);
    } catch (error) {
      next(error);
    }
  },

  async uploadVideo(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.file) {
        throw new AppError("Video file is required.", 400, [
          { field: "video", message: "No video uploaded", code: "FILE_REQUIRED" },
        ]);
      }
      if (!isPlayableVideo(req.file.buffer, req.file.mimetype)) {
        throw new AppError("This file is not a valid MP4 or WebM video.", 400, [
          { field: "video", message: "Invalid video content", code: "INVALID_FILE_TYPE" },
        ]);
      }
      const uploaded = await storeVideo(
        req.file,
        "electrical-ecommerce/products/videos"
      );
      sendSuccess(res, uploaded, "Product video uploaded successfully", 201);
    } catch (error) {
      next(error);
    }
  },

  async uploadDocument(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      if (!req.file) {
        throw new AppError("Document file is required.", 400, [
          { field: "document", message: "No document uploaded", code: "FILE_REQUIRED" },
        ]);
      }
      const uploaded = await uploadImageBufferToCloudinary(
        req.file.buffer,
        "electrical-ecommerce/products/documents",
        "raw"
      );
      sendSuccess(res, uploaded, "Product document uploaded successfully", 201);
    } catch (error) {
      next(error);
    }
  },
};
