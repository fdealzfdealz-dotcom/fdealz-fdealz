import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate";
import { authorize } from "../../middlewares/authorize";
import { requirePermission } from "../../middlewares/requirePermission";
import { uploadCategoryImage } from "../../middlewares/upload";
import { validate } from "../../middlewares/validate";
import { brandController } from "./brands.controller";
import {
  brandIdParamSchema,
  createBrandSchema,
  listBrandsSchema,
  toggleBrandStatusSchema,
  updateBrandSchema,
} from "./brands.validation";

const adminBrandsRouter = Router();

adminBrandsRouter.use(
  authenticate,
  authorize("SUPER_ADMIN", "PRODUCT_MANAGER", "CATEGORY_MANAGER")
);

adminBrandsRouter.get(
  "/",
  requirePermission("catalog:read"),
  validate(listBrandsSchema),
  brandController.list
);

adminBrandsRouter.post(
  "/upload-logo",
  requirePermission("catalog:write"),
  uploadCategoryImage.single("image"),
  brandController.uploadLogo
);

adminBrandsRouter.post(
  "/",
  requirePermission("catalog:write"),
  validate(createBrandSchema),
  brandController.create
);

adminBrandsRouter.get(
  "/:id",
  requirePermission("catalog:read"),
  validate(brandIdParamSchema),
  brandController.getById
);

adminBrandsRouter.patch(
  "/:id",
  requirePermission("catalog:write"),
  validate(updateBrandSchema),
  brandController.update
);

adminBrandsRouter.patch(
  "/:id/status",
  requirePermission("catalog:write"),
  validate(toggleBrandStatusSchema),
  brandController.toggleStatus
);

adminBrandsRouter.delete(
  "/:id",
  requirePermission("catalog:write"),
  validate(brandIdParamSchema),
  brandController.remove
);

export { adminBrandsRouter };
