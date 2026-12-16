/** One quantity discount tier of a product: buy minQuantity or more, get discountPercent off. */
export interface QuantityTier {
  minQuantity: number;
  discountPercent: unknown; // Prisma Decimal, string or number
}

/** The % off for this quantity: the best tier whose minimum is reached, or 0. */
export function quantityDiscountPercent(
  tiers: QuantityTier[] | null | undefined,
  quantity: number
): number {
  let best = 0;
  for (const tier of tiers ?? []) {
    const pct = Number(tier.discountPercent);
    if (quantity >= tier.minQuantity && pct > best) best = pct;
  }
  return Math.min(best, 90);
}

/** Unit price after the quantity discount, rounded to paise. */
export function discountedUnitPrice(price: number, percent: number): number {
  if (percent <= 0) return price;
  return Math.round(price * (1 - percent / 100) * 100) / 100;
}
