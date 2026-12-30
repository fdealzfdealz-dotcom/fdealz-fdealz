import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate";
import { authorize } from "../../middlewares/authorize";
import { requirePermission } from "../../middlewares/requirePermission";
import {
  uploadCategoryImage,
  uploadProductDocument,
  uploadProductVideo,
} from "../../middlewares/upload";
import { validate } from "../../middlewares/validate";
import { productController } from "./products.controller";
import {
  bulkImportProductsSchema,
  bulkUpdateProductsSchema,
  createProductSchema,
  deleteImageParamsSchema,
  listProductsSchema,
  productIdParamSchema,
  reorderImagesSchema,
  updateProductSchema,
  updateProductStatusSchema,
} from "./products.validation";

const adminProductsRouter = Router();

adminProductsRouter.use(
  authenticate,
  authorize("SUPER_ADMIN", "PRODUCT_MANAGER")
);

adminProductsRouter.get(
  "/",
  requirePermission("catalog:read"),
  validate(listProductsSchema),
  productController.listAdmin
);

adminProductsRouter.get(
  "/next-skus",
  requirePermission("catalog:read"),
  productController.getNextSkus
);

adminProductsRouter.get(
  "/sku-check",
  requirePermission("catalog:read"),
  productController.checkSku
);

adminProductsRouter.get(
  "/bulk-export",
  requirePermission("catalog:read"),
  productController.bulkExport
);

adminProductsRouter.post(
  "/bulk-import",
  requirePermission("catalog:write"),
  validate(bulkImportProductsSchema),
  productController.bulkImport
);

adminProductsRouter.post(
  "/bulk-update",
  requirePermission("catalog:write"),
  validate(bulkUpdateProductsSchema),
  productController.bulkUpdate
);

adminProductsRouter.post(
  "/:id/duplicate",
  requirePermission("catalog:write"),
  validate(productIdParamSchema),
  productController.duplicate
);

adminProductsRouter.post(
  "/upload-image",
  requirePermission("catalog:write"),
  uploadCategoryImage.single("image"),
  productController.uploadImage
);

adminProductsRouter.post(
  "/upload-video",
  requirePermission("catalog:write"),
  uploadProductVideo.single("video"),
  productController.uploadVideo
);

adminProductsRouter.post(
  "/upload-document",
  requirePermission("catalog:write"),
  uploadProductDocument.single("document"),
  productController.uploadDocument
);

adminProductsRouter.post(
  "/",
  requirePermission("catalog:write"),
  validate(createProductSchema),
  productController.create
);

adminProductsRouter.get(
  "/:id",
  requirePermission("catalog:read"),
  validate(productIdParamSchema),
  productController.getById
);

adminProductsRouter.patch(
  "/:id",
  requirePermission("catalog:write"),
  validate(updateProductSchema),
  productController.update
);

adminProductsRouter.delete(
  "/:id",
  requirePermission("catalog:write"),
  validate(productIdParamSchema),
  productController.remove
);

adminProductsRouter.patch(
  "/:id/status",
  requirePermission("catalog:write"),
  validate(updateProductStatusSchema),
  productController.updateStatus
);

adminProductsRouter.patch(
  "/:id/images/reorder",
  requirePermission("catalog:write"),
  validate(reorderImagesSchema),
  productController.reorderImages
);

adminProductsRouter.delete(
  "/:id/images/:imageId",
  requirePermission("catalog:write"),
  validate(deleteImageParamsSchema),
  productController.deleteImage
);

export { adminProductsRouter };
