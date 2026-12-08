import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate";
import { authorize } from "../../middlewares/authorize";
import { requirePermission } from "../../middlewares/requirePermission";
import { validate } from "../../middlewares/validate";
import { attributeController } from "./attributes.controller";
import {
  attributeIdParamSchema,
  byCategoriesSchema,
  createAttributeSchema,
  listAttributesSchema,
  updateAttributeSchema,
  validateAttributeValuesSchema,
} from "./attributes.validation";

const adminAttributesRouter = Router();

adminAttributesRouter.use(
  authenticate,
  authorize("SUPER_ADMIN", "CATEGORY_MANAGER", "PRODUCT_MANAGER")
);

adminAttributesRouter.get(
  "/",
  requirePermission("catalog:read"),
  validate(listAttributesSchema),
  attributeController.list
);

adminAttributesRouter.post(
  "/by-categories",
  requirePermission("catalog:read"),
  validate(byCategoriesSchema),
  attributeController.getByCategories
);

adminAttributesRouter.post(
  "/validate-values",
  requirePermission("catalog:write"),
  validate(validateAttributeValuesSchema),
  attributeController.validateValues
);

adminAttributesRouter.post(
  "/",
  requirePermission("catalog:write"),
  validate(createAttributeSchema),
  attributeController.create
);

adminAttributesRouter.get(
  "/:id",
  requirePermission("catalog:read"),
  validate(attributeIdParamSchema),
  attributeController.getById
);

adminAttributesRouter.patch(
  "/:id",
  requirePermission("catalog:write"),
  validate(updateAttributeSchema),
  attributeController.update
);

adminAttributesRouter.delete(
  "/:id",
  requirePermission("catalog:write"),
  validate(attributeIdParamSchema),
  attributeController.remove
);

export { adminAttributesRouter };
