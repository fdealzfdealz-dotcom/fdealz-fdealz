import { Router } from "express";
import { validate } from "../../middlewares/validate";
import { brandController } from "./brands.controller";
import { brandSlugParamSchema, listBrandsSchema } from "./brands.validation";

const brandsRouter = Router();

brandsRouter.get("/", validate(listBrandsSchema), brandController.listPublic);
brandsRouter.get(
  "/:slug",
  validate(brandSlugParamSchema),
  brandController.getBySlug
);

export { brandsRouter };
