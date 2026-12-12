import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate";
import { authorize } from "../../middlewares/authorize";
import { requirePermission } from "../../middlewares/requirePermission";
import { uploadCategoryImage } from "../../middlewares/upload";
import { validate } from "../../middlewares/validate";
import { categoryController } from "./categories.controller";
import {
  categoryIdParamSchema,
  createCategorySchema,
  listCategoriesSchema,
  moveCategorySchema,
  reorderCategorySchema,
  toggleCategoryStatusSchema,
  updateCategorySchema,
} from "./categories.validation";

const adminCategoriesRouter = Router();

// The product form lists categories too, so product managers may read them
adminCategoriesRouter.get(
  "/tree",
  authenticate,
  authorize("SUPER_ADMIN", "CATEGORY_MANAGER", "PRODUCT_MANAGER"),
  requirePermission("catalog:read"),
  categoryController.getAdminTree
);

adminCategoriesRouter.use(
  authenticate,
  authorize("SUPER_ADMIN", "CATEGORY_MANAGER")
);

adminCategoriesRouter.get(
  "/",
  requirePermission("catalog:read"),
  validate(listCategoriesSchema),
  categoryController.list
);

adminCategoriesRouter.post(
  "/upload-image",
  requirePermission("catalog:write"),
  uploadCategoryImage.single("image"),
  categoryController.uploadImage
);

adminCategoriesRouter.post(
  "/",
  requirePermission("catalog:write"),
  validate(createCategorySchema),
  categoryController.create
);

adminCategoriesRouter.get(
  "/:id",
  requirePermission("catalog:read"),
  validate(categoryIdParamSchema),
  categoryController.getById
);

adminCategoriesRouter.patch(
  "/:id",
  requirePermission("catalog:write"),
  validate(updateCategorySchema),
  categoryController.update
);

adminCategoriesRouter.patch(
  "/:id/status",
  requirePermission("catalog:write"),
  validate(toggleCategoryStatusSchema),
  categoryController.toggleStatus
);

adminCategoriesRouter.patch(
  "/:id/reorder",
  requirePermission("catalog:write"),
  validate(reorderCategorySchema),
  categoryController.reorder
);

adminCategoriesRouter.patch(
  "/:id/move",
  requirePermission("catalog:write"),
  validate(moveCategorySchema),
  categoryController.move
);

adminCategoriesRouter.delete(
  "/:id",
  requirePermission("catalog:write"),
  validate(categoryIdParamSchema),
  categoryController.remove
);

export { adminCategoriesRouter };
