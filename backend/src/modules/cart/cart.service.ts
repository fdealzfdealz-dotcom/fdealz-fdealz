import { DiscountType, ProductStatus } from "@prisma/client";
import { AppError } from "../../utils/AppError";
import { withTransaction } from "../../utils/transaction";
import { discountedUnitPrice, quantityDiscountPercent } from "../../utils/quantityDiscount";
import { cartRepository } from "./cart.repository";
import type {
  AddCartItemDTO,
  CartActor,
  CartSummaryTotals,
  UpdateCartItemDTO,
} from "./cart.types";

type CartWithItems = NonNullable<
  Awaited<ReturnType<typeof cartRepository.findByUserId>>
>;

const FREE_SHIPPING_THRESHOLD = 999;
const FLAT_SHIPPING_RATE = 79;

async function getOrCreateCart(actor: CartActor): Promise<CartWithItems> {
  if (actor.userId) {
    const existing = await cartRepository.findByUserId(actor.userId);
    if (existing) return existing;
    return cartRepository.createForUser(actor.userId);
  }

  if (actor.sessionId) {
    const existing = await cartRepository.findBySessionId(actor.sessionId);
    if (existing) return existing;
    return cartRepository.createForSession(actor.sessionId);
  }

  throw new AppError("Cart session or user authentication required.", 400);
}

async function computeTotals(
  cart: CartWithItems,
  couponCode?: string | null
): Promise<CartSummaryTotals> {
  let subtotal = 0;
  let taxTotal = 0;

  for (const item of cart.items) {
    const unitPrice = discountedUnitPrice(
      Number(item.variant.price),
      quantityDiscountPercent(item.variant.product.quantityDiscounts, item.quantity)
    );
    const lineSubtotal = unitPrice * item.quantity;
    const taxRate = Number(item.variant.product.taxRate ?? 0);
    const lineTax = (lineSubtotal * taxRate) / 100;

    subtotal += lineSubtotal;
    taxTotal += lineTax;
  }

  let discountTotal = 0;
  let freeShipping = false;
  let appliedCode: string | null = null;

  if (couponCode) {
    const coupon = await cartRepository.findCouponByCode(couponCode);
    const now = Date.now();
    if (
      !coupon ||
      !coupon.isActive ||
      coupon.startsAt.getTime() > now ||
      coupon.expiresAt.getTime() < now
    ) {
      throw new AppError("Coupon is invalid or expired.", 400, [
        { field: "couponCode", message: "Invalid or expired coupon", code: "INVALID_COUPON" },
      ]);
    }

    if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
      throw new AppError("Coupon usage limit reached.", 400);
    }

    if (
      coupon.minOrderAmount !== null &&
      subtotal < Number(coupon.minOrderAmount)
    ) {
      throw new AppError(
        `Minimum order amount of ₹${coupon.minOrderAmount} required for this coupon.`,
        400
      );
    }

    appliedCode = coupon.code;
    if (coupon.discountType === DiscountType.PERCENTAGE) {
      discountTotal = (subtotal * Number(coupon.discountValue)) / 100;
      if (coupon.maxDiscountAmount !== null) {
        discountTotal = Math.min(discountTotal, Number(coupon.maxDiscountAmount));
      }
    } else if (coupon.discountType === DiscountType.FIXED_AMOUNT) {
      discountTotal = Math.min(subtotal, Number(coupon.discountValue));
    } else if (coupon.discountType === DiscountType.FREE_SHIPPING) {
      freeShipping = true;
    }
  }

  const discountedSubtotal = Math.max(0, subtotal - discountTotal);
  const shippingEstimate =
    subtotal === 0 || freeShipping || discountedSubtotal >= FREE_SHIPPING_THRESHOLD
      ? 0
      : FLAT_SHIPPING_RATE;

  const grandTotal = discountedSubtotal + taxTotal + shippingEstimate;

  return {
    subtotal: subtotal.toFixed(2),
    discountTotal: discountTotal.toFixed(2),
    taxTotal: taxTotal.toFixed(2),
    shippingEstimate: shippingEstimate.toFixed(2),
    grandTotal: grandTotal.toFixed(2),
    couponCode: appliedCode,
  };
}

function assertCartOwnership(
  cart: { userId: string | null; sessionId: string | null },
  actor: CartActor
) {
  if (actor.userId && cart.userId !== actor.userId) {
    throw new AppError("Forbidden: cannot access another user's cart.", 403);
  }
  if (!actor.userId && actor.sessionId && cart.sessionId !== actor.sessionId) {
    throw new AppError("Forbidden: cannot access another session's cart.", 403);
  }
}

export const cartService = {
  /** Coupons shoppers may be shown: the same checks as applying one, except the minimum order. */
  async listCoupons() {
    const coupons = await cartRepository.findPublicCoupons(new Date());
    return coupons
      .filter((c) => c.usageLimit === null || c.usedCount < c.usageLimit)
      .map(({ usageLimit: _limit, usedCount: _used, ...coupon }) => coupon);
  },

  async getCart(actor: CartActor, couponCode?: string) {
    const cart = await getOrCreateCart(actor);
    const totals = await computeTotals(cart, couponCode);
    // Each line's price after its quantity discount, for the cart page
    const items = cart.items.map((item) => {
      const quantityDiscountPct = quantityDiscountPercent(
        item.variant.product.quantityDiscounts,
        item.quantity
      );
      return {
        ...item,
        quantityDiscountPercent: quantityDiscountPct,
        unitPrice: discountedUnitPrice(Number(item.variant.price), quantityDiscountPct).toFixed(2),
      };
    });
    return { cart: { ...cart, items }, totals };
  },

  async addItem(actor: CartActor, dto: AddCartItemDTO) {
    const variant = await cartRepository.findVariantWithStock(dto.variantId);
    if (!variant || !variant.isActive || variant.product.status !== ProductStatus.ACTIVE) {
      throw new AppError("Product variant is unavailable.", 404);
    }

    const available =
      (variant.inventory?.quantityOnHand ?? 0) -
      (variant.inventory?.quantityReserved ?? 0);

    const cart = await getOrCreateCart(actor);
    const existingItem = cart.items.find((i) => i.variantId === dto.variantId);
    const nextQty = (existingItem?.quantity ?? 0) + dto.quantity;

    if (nextQty > available) {
      throw new AppError(
        `Insufficient stock. Only ${Math.max(0, available)} unit(s) available.`,
        400,
        [{ field: "quantity", message: "Insufficient stock", code: "OUT_OF_STOCK" }]
      );
    }

    await cartRepository.upsertCartItem(
      cart.id,
      dto.variantId,
      nextQty,
      String(variant.price)
    );

    return this.getCart(actor);
  },

  async updateItem(actor: CartActor, itemId: string, dto: UpdateCartItemDTO) {
    const item = await cartRepository.findCartItemById(itemId);
    if (!item) {
      throw new AppError("Cart item not found.", 404);
    }

    assertCartOwnership(item.cart, actor);

    if (dto.quantity === 0) {
      await cartRepository.deleteCartItem(itemId);
      return this.getCart(actor);
    }

    const available =
      (item.variant.inventory?.quantityOnHand ?? 0) -
      (item.variant.inventory?.quantityReserved ?? 0);

    if (dto.quantity > available) {
      throw new AppError(
        `Insufficient stock. Only ${Math.max(0, available)} unit(s) available.`,
        400
      );
    }

    await cartRepository.updateCartItemQuantity(
      itemId,
      dto.quantity,
      String(item.variant.price)
    );

    return this.getCart(actor);
  },

  async removeItem(actor: CartActor, itemId: string) {
    const item = await cartRepository.findCartItemById(itemId);
    if (!item) {
      throw new AppError("Cart item not found.", 404);
    }

    assertCartOwnership(item.cart, actor);
    await cartRepository.deleteCartItem(itemId);
    return this.getCart(actor);
  },

  async mergeGuestCart(userId: string, guestSessionId?: string) {
    if (!guestSessionId) {
      return this.getCart({ userId });
    }

    await withTransaction(async (tx) => {
      const guestCart = await cartRepository.findBySessionId(guestSessionId, tx);
      if (!guestCart || guestCart.items.length === 0) {
        return;
      }

      let userCart = await cartRepository.findByUserId(userId, tx);
      if (!userCart) {
        userCart = await cartRepository.createForUser(userId, tx);
      }

      for (const guestItem of guestCart.items) {
        const available =
          (guestItem.variant.inventory?.quantityOnHand ?? 0) -
          (guestItem.variant.inventory?.quantityReserved ?? 0);
        if (available <= 0) continue;

        const existingUserItem = userCart.items.find(
          (i) => i.variantId === guestItem.variantId
        );
        const mergedQty = Math.min(
          available,
          (existingUserItem?.quantity ?? 0) + guestItem.quantity
        );

        await cartRepository.upsertCartItem(
          userCart.id,
          guestItem.variantId,
          mergedQty,
          String(guestItem.variant.price),
          tx
        );
      }

      await cartRepository.deleteCart(guestCart.id, tx);
    });

    return this.getCart({ userId });
  },
};
