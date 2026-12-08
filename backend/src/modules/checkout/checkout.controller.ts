import type { NextFunction, Request, Response } from "express";
import { sendSuccess } from "../../utils/apiResponse";
import type { CartActor } from "../cart/cart.types";
import { checkoutService } from "./checkout.service";
import { checkIndianPinServiceability } from "./shipping.service";

function resolveActor(req: Request): CartActor {
  if (req.user?.id) {
    return { userId: req.user.id };
  }
  const sessionId =
    (req.cookies?.cart_session_id as string | undefined) ||
    req.header("x-cart-session");
  return { sessionId };
}

export const checkoutController = {
  checkPin(req: Request, res: Response, next: NextFunction): void {
    try {
      const subtotal = Number(req.query.subtotal ?? 0);
      const result = checkIndianPinServiceability(
        String(req.params.pinCode),
        Number.isFinite(subtotal) ? subtotal : 0
      );
      sendSuccess(res, result, "PIN code serviceability checked");
    } catch (error) {
      next(error);
    }
  },

  async preview(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const result = await checkoutService.preview(resolveActor(req), req.body);
      sendSuccess(res, result, "Checkout preview calculated");
    } catch (error) {
      next(error);
    }
  },

  async confirm(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const idempotencyKey =
        req.header("idempotency-key") ?? req.body.idempotencyKey;
      const order = await checkoutService.confirm(resolveActor(req), {
        ...req.body,
        idempotencyKey,
      });
      sendSuccess(res, order, "Order confirmed and awaiting payment", 201);
    } catch (error) {
      next(error);
    }
  },
};
