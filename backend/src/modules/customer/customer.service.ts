import crypto from "crypto";
import { AppError } from "../../utils/AppError";
import { buildPaginationMeta, parsePagination } from "../../utils/pagination";
import { withTransaction } from "../../utils/transaction";
import { customerRepository } from "./customer.repository";

export const customerService = {
  // Addresses
  listAddresses(userId: string) {
    return customerRepository.findAddressesByUserId(userId);
  },

  createAddress(
    userId: string,
    dto: {
      label?: string;
      fullName: string;
      phone: string;
      addressLine1: string;
      addressLine2?: string;
      city: string;
      state: string;
      postalCode: string;
      country: string;
      isDefault?: boolean;
    }
  ) {
    return withTransaction(async (tx) => {
      if (dto.isDefault) {
        await customerRepository.clearDefaultAddresses(userId, tx);
      }
      return customerRepository.createAddress({ ...dto, userId }, tx);
    });
  },

  updateAddress(
    userId: string,
    addressId: string,
    dto: Record<string, unknown>
  ) {
    return withTransaction(async (tx) => {
      const existing = await customerRepository.findAddressById(addressId, tx);
      if (!existing) {
        throw new AppError("Address not found.", 404);
      }
      if (existing.userId !== userId) {
        throw new AppError("Forbidden: cannot access another user's address.", 403);
      }
      if (dto.isDefault === true) {
        await customerRepository.clearDefaultAddresses(userId, tx);
      }
      return customerRepository.updateAddress(addressId, dto, tx);
    });
  },

  deleteAddress(userId: string, addressId: string) {
    return withTransaction(async (tx) => {
      const existing = await customerRepository.findAddressById(addressId, tx);
      if (!existing) {
        throw new AppError("Address not found.", 404);
      }
      if (existing.userId !== userId) {
        throw new AppError("Forbidden: cannot delete another user's address.", 403);
      }
      return customerRepository.deleteAddress(addressId, tx);
    });
  },

  // Orders
  async listOrders(userId: string, query: { page?: number; limit?: number }) {
    const { page, limit, skip } = parsePagination(query);
    const [items, total] = await customerRepository.findOrdersByUserId(
      userId,
      skip,
      limit
    );
    return {
      items,
      pagination: buildPaginationMeta(total, page, limit),
    };
  },

  async getOrderById(userId: string, orderId: string) {
    const order = await customerRepository.findOrderById(orderId);
    if (!order) {
      throw new AppError("Order not found.", 404);
    }
    if (order.userId !== userId) {
      throw new AppError("Forbidden: cannot access another user's order.", 403);
    }
    return order;
  },

  // Returns
  listReturns(userId: string) {
    return customerRepository.findReturnsByUserId(userId);
  },

  async createReturn(
    userId: string,
    dto: {
      orderId: string;
      reason: string;
      customerNotes?: string;
      items: Array<{ orderItemId: string; quantity: number; reason?: string }>;
    }
  ) {
    const order = await customerRepository.findOrderById(dto.orderId);
    if (!order) {
      throw new AppError("Order not found.", 404);
    }
    if (order.userId !== userId) {
      throw new AppError("Forbidden: cannot request return for another user's order.", 403);
    }

    const returnNumber = `RET-${Date.now()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

    return withTransaction((tx) =>
      customerRepository.createReturnRequest(
        {
          returnNumber,
          order: { connect: { id: dto.orderId } },
          user: { connect: { id: userId } },
          reason: dto.reason,
          customerNotes: dto.customerNotes,
          items: {
            create: dto.items.map((item) => ({
              orderItemId: item.orderItemId,
              quantity: item.quantity,
              reason: item.reason,
            })),
          },
        },
        tx
      )
    );
  },

  // Reviews
  listReviews(userId: string) {
    return customerRepository.findReviewsByUserId(userId);
  },

  async createOrUpdateReview(
    userId: string,
    dto: { productId: string; rating: number; title?: string; comment?: string }
  ) {
    const deliveredOrder = await customerRepository.findDeliveredOrderForProduct(
      userId,
      dto.productId
    );

    return customerRepository.upsertReview(userId, dto.productId, {
      orderId: deliveredOrder?.id,
      rating: dto.rating,
      title: dto.title,
      comment: dto.comment,
      isVerifiedPurchase: Boolean(deliveredOrder),
    });
  },
};
