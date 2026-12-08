import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/apiResponse";
import { wishlistService } from "./wishlist.service";

export const wishlistController = {
  async getWishlist(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const wishlist = await wishlistService.getWishlist(req.user!.id);
      sendSuccess(res, wishlist, "Wishlist fetched successfully");
    } catch (error) {
      next(error);
    }
  },

  async addItem(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const wishlist = await wishlistService.addItem(
        req.user!.id,
        req.body.productId,
        req.body.variantId
      );
      sendSuccess(res, wishlist, "Product added to wishlist", 201);
    } catch (error) {
      next(error);
    }
  },

  async removeItem(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const wishlist = await wishlistService.removeItem(
        req.user!.id,
        String(req.params.itemId)
      );
      sendSuccess(res, wishlist, "Product removed from wishlist");
    } catch (error) {
      next(error);
    }
  },

  async moveToCart(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const result = await wishlistService.moveToCart(
        req.user!.id,
        String(req.params.itemId)
      );
      sendSuccess(res, result, "Item moved to cart");
    } catch (error) {
      next(error);
    }
  },
};
