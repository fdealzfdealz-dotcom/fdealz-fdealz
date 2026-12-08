import { Router } from "express";
import { authenticate } from "../../middlewares/authenticate";
import { validate } from "../../middlewares/validate";
import { wishlistController } from "./wishlist.controller";
import {
  addWishlistItemSchema,
  wishlistItemIdParamSchema,
} from "./wishlist.validation";

const wishlistRouter = Router();

wishlistRouter.use(authenticate);

wishlistRouter.get("/", wishlistController.getWishlist);
wishlistRouter.post(
  "/items",
  validate(addWishlistItemSchema),
  wishlistController.addItem
);
wishlistRouter.delete(
  "/items/:itemId",
  validate(wishlistItemIdParamSchema),
  wishlistController.removeItem
);
wishlistRouter.post(
  "/items/:itemId/move-to-cart",
  validate(wishlistItemIdParamSchema),
  wishlistController.moveToCart
);

export { wishlistRouter };
