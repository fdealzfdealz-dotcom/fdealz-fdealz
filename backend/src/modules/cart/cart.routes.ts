import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate";
import { optionalAuthenticate } from "../../middlewares/optionalAuthenticate";
import { validate } from "../../middlewares/validate";
import { cartController } from "./cart.controller";
import {
  addCartItemSchema,
  applyCouponSchema,
  cartItemIdParamSchema,
  updateCartItemSchema,
} from "./cart.validation";

const cartRouter = Router();

cartRouter.get("/", optionalAuthenticate, cartController.getCart);

cartRouter.post(
  "/items",
  optionalAuthenticate,
  validate(addCartItemSchema),
  cartController.addItem
);

cartRouter.patch(
  "/items/:itemId",
  optionalAuthenticate,
  validate(updateCartItemSchema),
  cartController.updateItem
);

cartRouter.delete(
  "/items/:itemId",
  optionalAuthenticate,
  validate(cartItemIdParamSchema),
  cartController.removeItem
);

cartRouter.get("/coupons", cartController.listCoupons);

cartRouter.post(
  "/apply-coupon",
  optionalAuthenticate,
  validate(applyCouponSchema),
  cartController.applyCoupon
);

cartRouter.post("/merge", authenticate, cartController.mergeCart);

export { cartRouter };
