import crypto from "crypto";
import type { NextFunction, Request, Response } from "express";
import { env } from "../../config/env";
import { sendSuccess } from "../../utils/apiResponse";
import type { CartActor } from "./cart.types";
import { cartService } from "./cart.service";

const CART_SESSION_COOKIE = "cart_session_id";

function resolveCartActor(req: Request, res: Response): CartActor {
  if (req.user?.id) {
    return { userId: req.user.id };
  }

  const headerSession = req.header("x-cart-session");
  const cookieSession = req.cookies?.[CART_SESSION_COOKIE] as string | undefined;
  let sessionId = headerSession || cookieSession;

  if (!sessionId) {
    sessionId = crypto.randomUUID();
    res.cookie(CART_SESSION_COOKIE, sessionId, {
      httpOnly: true,
      secure: env.nodeEnv === "production",
      sameSite: env.cookieSameSite,
      maxAge: 30 * 24 * 60 * 60 * 1000,
      path: "/",
    });
  }

  return { sessionId };
}

export const cartController = {
  async getCart(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const actor = resolveCartActor(req, res);
      const couponCode =
        typeof req.query.couponCode === "string" ? req.query.couponCode : undefined;
      const result = await cartService.getCart(actor, couponCode);
      sendSuccess(res, result, "Cart fetched successfully");
    } catch (error) {
      next(error);
    }
  },

  async addItem(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const actor = resolveCartActor(req, res);
      const result = await cartService.addItem(actor, req.body);
      sendSuccess(res, result, "Item added to cart", 201);
    } catch (error) {
      next(error);
    }
  },

  async updateItem(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const actor = resolveCartActor(req, res);
      const result = await cartService.updateItem(
        actor,
        String(req.params.itemId),
        req.body
      );
      sendSuccess(res, result, "Cart item updated");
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
      const actor = resolveCartActor(req, res);
      const result = await cartService.removeItem(
        actor,
        String(req.params.itemId)
      );
      sendSuccess(res, result, "Cart item removed");
    } catch (error) {
      next(error);
    }
  },

  async listCoupons(
    _req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      sendSuccess(res, await cartService.listCoupons(), "Coupons fetched");
    } catch (error) {
      next(error);
    }
  },

  async applyCoupon(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const actor = resolveCartActor(req, res);
      const result = await cartService.getCart(actor, req.body.couponCode);
      sendSuccess(res, result, "Coupon applied successfully");
    } catch (error) {
      next(error);
    }
  },

  async mergeCart(
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> {
    try {
      const guestSessionId =
        (req.cookies?.[CART_SESSION_COOKIE] as string | undefined) ||
        req.header("x-cart-session");
      const result = await cartService.mergeGuestCart(
        req.user!.id,
        guestSessionId
      );
      res.clearCookie(CART_SESSION_COOKIE, { path: "/" });
      sendSuccess(res, result, "Cart merged successfully");
    } catch (error) {
      next(error);
    }
  },
};
