import type { BackendCartItem } from "@/services/cartService";
import type { CartLineItem } from "@/store";

/** Maps server cart items to the local shape used for the header cart count. */
export function toCartLineItems(items: BackendCartItem[]): CartLineItem[] {
  return items.map((item) => ({
    productId: item.variant.product.id,
    variantId: item.variantId,
    sku: item.variant.sku,
    name: item.variant.product.name,
    slug: item.variant.product.slug,
    variantName: item.variant.name,
    price: Number(item.unitPriceSnapshot),
    imageUrl: item.variant.product.images[0]?.url ?? null,
    quantity: item.quantity,
  }));
}
