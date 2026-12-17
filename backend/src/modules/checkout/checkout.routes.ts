import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate";
import { optionalAuthenticate } from "../../middlewares/optionalAuthenticate";
import { validate } from "../../middlewares/validate";
import { checkoutController } from "./checkout.controller";
import {
  checkoutConfirmSchema,
  checkoutPreviewSchema,
  pinServiceabilitySchema,
} from "./checkout.validation";

const checkoutRouter = Router();

checkoutRouter.get(
  "/serviceability/:pinCode",
  validate(pinServiceabilitySchema),
  checkoutController.checkPin
);

checkoutRouter.post(
  "/preview",
  optionalAuthenticate,
  validate(checkoutPreviewSchema),
  checkoutController.preview
);

// Only signed-in customers can place an order
checkoutRouter.post(
  "/confirm",
  authenticate,
  validate(checkoutConfirmSchema),
  checkoutController.confirm
);

export { checkoutRouter };
