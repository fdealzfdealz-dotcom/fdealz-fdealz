import { AppError } from "../../utils/AppError";
import { withTransaction } from "../../utils/transaction";
import { cartService } from "../cart/cart.service";
import { wishlistRepository } from "./wishlist.repository";

export const wishlistService = {
  async getWishlist(userId: string) {
    const existing = await wishlistRepository.findDefaultByUserId(userId);
    if (existing) return existing;
    return wishlistRepository.createDefault(userId);
  },

  async addItem(userId: string, productId: string, variantId?: string) {
    const wishlist = await this.getWishlist(userId);
    const existing = await wishlistRepository.findExistingItem(
      wishlist.id,
      productId,
      variantId ?? null
    );
    if (!existing) {
      await wishlistRepository.addItem(
        wishlist.id,
        productId,
        variantId ?? null
      );
    }
    return this.getWishlist(userId);
  },

  async removeItem(userId: string, itemId: string) {
    const item = await wishlistRepository.findItemById(itemId);
    if (!item) {
      throw new AppError("Wishlist item not found.", 404);
    }
    if (item.wishlist.userId !== userId) {
      throw new AppError("Forbidden: cannot modify another user's wishlist.", 403);
    }
    await wishlistRepository.deleteItem(itemId);
    return this.getWishlist(userId);
  },

  async moveToCart(userId: string, itemId: string) {
    const item = await wishlistRepository.findItemById(itemId);
    if (!item) {
      throw new AppError("Wishlist item not found.", 404);
    }
    if (item.wishlist.userId !== userId) {
      throw new AppError("Forbidden: cannot modify another user's wishlist.", 403);
    }

    const targetVariantId =
      item.variantId ?? item.product.variants[0]?.id;

    if (!targetVariantId) {
      throw new AppError("No active sellable variant found for this product.", 400);
    }

    const cartResult = await cartService.addItem(
      { userId },
      { variantId: targetVariantId, quantity: 1 }
    );

    await withTransaction(async (tx) => {
      await wishlistRepository.deleteItem(itemId, tx);
    });

    const wishlist = await this.getWishlist(userId);
    return { wishlist, cart: cartResult };
  },
};
