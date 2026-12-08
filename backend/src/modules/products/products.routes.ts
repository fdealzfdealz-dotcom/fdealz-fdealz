import { Router } from "express";
import { validate } from "../../middlewares/validate";
import { reviewsController } from "../reviews/reviews.controller";
import { productController } from "./products.controller";
import {
  compareProductsSchema,
  listProductsSchema,
  productSlugParamSchema,
} from "./products.validation";

const productsRouter = Router();

productsRouter.get("/", validate(listProductsSchema), productController.listPublic);
productsRouter.get("/featured", productController.getFeatured);
productsRouter.get(
  "/compare",
  validate(compareProductsSchema),
  productController.compare
);
productsRouter.get(
  "/:slug",
  validate(productSlugParamSchema),
  productController.getBySlug
);
productsRouter.get(
  "/:slug/related",
  validate(productSlugParamSchema),
  productController.getRelated
);
productsRouter.get(
  "/:slug/reviews",
  validate(productSlugParamSchema),
  reviewsController.listPublic
);

export { productsRouter };
