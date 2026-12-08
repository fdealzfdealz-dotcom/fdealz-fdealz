import { Router } from "express";
import { validate } from "../../middlewares/validate";
import { attributeController } from "../attributes/attributes.controller";
import { categoryController } from "./categories.controller";
import {
  categoryProductsQuerySchema,
  categorySlugParamSchema,
} from "./categories.validation";

const categoriesRouter = Router();

categoriesRouter.get("/tree", categoryController.getCustomerTree);

categoriesRouter.get(
  "/:slug",
  validate(categorySlugParamSchema),
  categoryController.getBySlug
);

categoriesRouter.get(
  "/:slug/children",
  validate(categorySlugParamSchema),
  categoryController.getChildrenBySlug
);

categoriesRouter.get(
  "/:slug/products",
  validate(categoryProductsQuerySchema),
  categoryController.getProductsBySlug
);

categoriesRouter.get(
  "/:slug/filters",
  validate(categorySlugParamSchema),
  attributeController.getCustomerFilters
);

export { categoriesRouter };
