import { DiscountType, type Coupon } from "@prisma/client";
import { prisma } from "../../config/prisma";
import { AppError } from "../../utils/AppError";

export interface CouponRules {
  firstOrderOnly?: boolean;
  productIds?: string[];
  categoryIds?: string[];
  customerIds?: string[];
  isAutomatic?: boolean;
  buyX?: number;
  getY?: number;
  isArchived?: boolean;
}

export type CouponRulesMap = Record<string, CouponRules>;

export async function getAllCouponRules(): Promise<CouponRulesMap> {
  const row = await prisma.storeSetting.findUnique({
    where: { key: "coupon_rules" },
  });
  if (!row) return {};
  const val = row.value as unknown;
  if (typeof val === "string") {
    try {
      const parsed = JSON.parse(val);
      return parsed && typeof parsed === "object" ? (parsed as CouponRulesMap) : {};
    } catch {
      return {};
    }
  }
  return val && typeof val === "object" ? (val as CouponRulesMap) : {};
}

export async function saveCouponRules(
  couponId: string,
  rules: CouponRules | null
): Promise<void> {
  const map = await getAllCouponRules();
  if (rules === null) {
    delete map[couponId];
  } else {
    map[couponId] = rules;
  }
  await prisma.storeSetting.upsert({
    where: { key: "coupon_rules" },
    create: {
      key: "coupon_rules",
      value: JSON.stringify(map),
      group: "marketing",
    },
    update: {
      value: JSON.stringify(map),
    },
  });
}

export interface CartValidationItem {
  productId: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  categoryIds?: string[];
}

export async function validateAndComputeCoupon(params: {
  coupon: Coupon;
  rules?: CouponRules;
  userId?: string | null;
  subtotal: number;
  items: CartValidationItem[];
}): Promise<{
  discountTotal: number;
  freeShipping: boolean;
}> {
  const { coupon, rules, userId, subtotal, items } = params;
  const now = Date.now();

  if (
    !coupon.isActive ||
    rules?.isArchived ||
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

  if (coupon.usageLimitPerUser !== null && userId) {
    const userUses = await prisma.couponUsage.count({
      where: { couponId: coupon.id, userId },
    });
    if (userUses >= coupon.usageLimitPerUser) {
      throw new AppError(
        `You have already used this coupon the maximum ${coupon.usageLimitPerUser} time(s).`,
        400
      );
    }
  }

  if (rules?.firstOrderOnly) {
    if (!userId) {
      throw new AppError("Sign in to use this first-order coupon.", 400);
    }
    const priorOrders = await prisma.order.count({
      where: {
        userId,
        status: { not: "CANCELLED" },
        orderNumber: { not: { startsWith: "CHK-" } },
      },
    });
    if (priorOrders > 0) {
      throw new AppError("This coupon is valid on your first order only.", 400);
    }
  }

  if (rules?.customerIds && rules.customerIds.length > 0) {
    if (!userId || !rules.customerIds.includes(userId)) {
      throw new AppError("This coupon is not valid for your account.", 400);
    }
  }

  if (coupon.minOrderAmount !== null && subtotal < Number(coupon.minOrderAmount)) {
    throw new AppError(
      `Minimum order amount of ₹${coupon.minOrderAmount} required for this coupon.`,
      400
    );
  }

  // Determine eligible items if product-specific or category-specific
  let eligibleItems = items;
  if (rules?.productIds && rules.productIds.length > 0) {
    const allowed = new Set(rules.productIds);
    eligibleItems = eligibleItems.filter((it) => allowed.has(it.productId));
  }
  if (rules?.categoryIds && rules.categoryIds.length > 0) {
    const allowedCats = new Set(rules.categoryIds);
    const missingCatProducts = eligibleItems
      .filter((it) => !it.categoryIds)
      .map((it) => it.productId);
    let catMap = new Map<string, string[]>();
    if (missingCatProducts.length > 0) {
      const links = await prisma.productCategory.findMany({
        where: { productId: { in: missingCatProducts } },
        select: { productId: true, categoryId: true },
      });
      catMap = new Map<string, string[]>();
      for (const l of links) {
        const arr = catMap.get(l.productId) ?? [];
        arr.push(l.categoryId);
        catMap.set(l.productId, arr);
      }
    }
    eligibleItems = eligibleItems.filter((it) => {
      const cats = it.categoryIds ?? catMap.get(it.productId) ?? [];
      return cats.some((c) => allowedCats.has(c));
    });
  }

  if (
    ((rules?.productIds && rules.productIds.length > 0) ||
      (rules?.categoryIds && rules.categoryIds.length > 0)) &&
    eligibleItems.length === 0
  ) {
    throw new AppError(
      "This coupon does not apply to any items in your cart.",
      400
    );
  }

  const eligibleSubtotal = eligibleItems.reduce((s, it) => s + it.lineTotal, 0);
  let discountTotal = 0;
  let freeShipping = false;

  if (rules?.buyX && rules?.getY && rules.buyX > 0 && rules.getY > 0) {
    const totalUnits = eligibleItems.reduce((s, it) => s + it.quantity, 0);
    const groupSize = rules.buyX + rules.getY;
    const freeUnits = Math.floor(totalUnits / groupSize) * rules.getY;
    if (freeUnits <= 0) {
      throw new AppError(
        `Add at least ${groupSize} eligible item(s) for Buy ${rules.buyX} Get ${rules.getY}.`,
        400
      );
    }
    const unitPrices: number[] = [];
    for (const it of eligibleItems) {
      for (let i = 0; i < it.quantity; i++) unitPrices.push(it.unitPrice);
    }
    unitPrices.sort((a, b) => a - b);
    discountTotal = unitPrices
      .slice(0, freeUnits)
      .reduce((s, p) => s + p, 0);
  } else if (coupon.discountType === DiscountType.PERCENTAGE) {
    discountTotal = (eligibleSubtotal * Number(coupon.discountValue)) / 100;
    if (coupon.maxDiscountAmount !== null) {
      discountTotal = Math.min(discountTotal, Number(coupon.maxDiscountAmount));
    }
  } else if (coupon.discountType === DiscountType.FIXED_AMOUNT) {
    discountTotal = Math.min(eligibleSubtotal, Number(coupon.discountValue));
  } else if (coupon.discountType === DiscountType.FREE_SHIPPING) {
    freeShipping = true;
  }

  return {
    discountTotal: Number(discountTotal.toFixed(2)),
    freeShipping,
  };
}

export async function findBestAutomaticCoupon(params: {
  userId?: string | null;
  subtotal: number;
  items: CartValidationItem[];
}): Promise<{
  coupon: Coupon;
  discountTotal: number;
  freeShipping: boolean;
} | null> {
  const rulesMap = await getAllCouponRules();
  const autoIds = Object.entries(rulesMap)
    .filter(([, r]) => r.isAutomatic && !r.isArchived)
    .map(([id]) => id);
  if (autoIds.length === 0) return null;

  const now = new Date();
  const candidates = await prisma.coupon.findMany({
    where: {
      id: { in: autoIds },
      isActive: true,
      startsAt: { lte: now },
      expiresAt: { gte: now },
    },
  });

  let best: { coupon: Coupon; discountTotal: number; freeShipping: boolean } | null = null;
  for (const coupon of candidates) {
    try {
      const res = await validateAndComputeCoupon({
        coupon,
        rules: rulesMap[coupon.id],
        userId: params.userId,
        subtotal: params.subtotal,
        items: params.items,
      });
      if (!best || res.discountTotal > best.discountTotal) {
        best = { coupon, ...res };
      }
    } catch {
      // Automatic coupon not applicable to this cart
    }
  }
  return best;
}
