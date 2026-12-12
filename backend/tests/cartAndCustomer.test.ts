import { DiscountType, ProductStatus } from "@prisma/client";
import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { env } from "../src/config/env";
import { cartRepository } from "../src/modules/cart/cart.repository";
import { customerRepository } from "../src/modules/customer/customer.repository";
import { wishlistRepository } from "../src/modules/wishlist/wishlist.repository";

vi.mock("../src/utils/sequence", () => ({
  nextSequenceNumber: vi.fn().mockResolvedValue("RET-001"),
}));

vi.mock("../src/utils/transaction", () => ({
  withTransaction: vi.fn((fn: (tx: unknown) => Promise<unknown>) => fn({})),
}));

vi.mock("../src/modules/cart/cart.repository", () => ({
  cartRepository: {
    findByUserId: vi.fn(),
    findBySessionId: vi.fn(),
    createForUser: vi.fn(),
    createForSession: vi.fn(),
    findVariantWithStock: vi.fn(),
    findCartItemById: vi.fn(),
    upsertCartItem: vi.fn(),
    updateCartItemQuantity: vi.fn(),
    deleteCartItem: vi.fn(),
    deleteCart: vi.fn(),
    findCouponByCode: vi.fn(),
    findPublicCoupons: vi.fn(),
  },
}));

vi.mock("../src/modules/wishlist/wishlist.repository", () => ({
  wishlistRepository: {
    findDefaultByUserId: vi.fn(),
    createDefault: vi.fn(),
    findItemById: vi.fn(),
    findExistingItem: vi.fn(),
    addItem: vi.fn(),
    deleteItem: vi.fn(),
  },
}));

vi.mock("../src/modules/customer/customer.repository", () => ({
  customerRepository: {
    findAddressesByUserId: vi.fn(),
    findAddressById: vi.fn(),
    clearDefaultAddresses: vi.fn(),
    createAddress: vi.fn(),
    updateAddress: vi.fn(),
    deleteAddress: vi.fn(),
    findOrdersByUserId: vi.fn(),
    findOrderById: vi.fn(),
    findReturnsByUserId: vi.fn(),
    createReturnRequest: vi.fn(),
    findReviewsByUserId: vi.fn(),
    findDeliveredOrderForProduct: vi.fn(),
    upsertReview: vi.fn(),
  },
}));

const app = createApp();

function userToken(userId: string) {
  return jwt.sign(
    {
      sub: userId,
      email: `${userId}@example.com`,
      roles: ["CUSTOMER"],
      permissions: [],
    },
    env.jwtAccessSecret,
    { expiresIn: "15m" }
  );
}

describe("Coupons shown in the cart", () => {
  it("lists usable coupons to guests without usage figures", async () => {
    const coupon = {
      code: "SAVE10",
      description: null,
      discountType: DiscountType.PERCENTAGE,
      discountValue: "10",
      minOrderAmount: null,
      maxDiscountAmount: null,
    };
    vi.mocked(cartRepository.findPublicCoupons).mockResolvedValueOnce([
      { ...coupon, usageLimit: null, usedCount: 7 },
      { ...coupon, code: "USEDUP", usageLimit: 5, usedCount: 5 },
    ] as never);

    const res = await request(app).get("/api/v1/cart/coupons");

    expect(res.status).toBe(200);
    expect(res.body.data).toEqual([coupon]);
  });
});

describe("Cart, Wishlist & Customer Ownership", () => {
  const userA = "11111111-1111-4111-8111-111111111111";
  const userB = "22222222-2222-4222-8222-222222222222";
  const variantId = "33333333-3333-4333-8333-333333333333";
  const cartItemId = "44444444-4444-4444-8444-444444444444";
  const wishlistItemId = "55555555-5555-4555-8555-555555555555";
  const addressId = "66666666-6666-4666-8666-666666666666";
  const orderId = "77777777-7777-4777-8777-777777777777";

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("computes subtotal, coupon discount, GST tax, shipping, and grand total on backend", async () => {
    vi.mocked(cartRepository.findByUserId).mockResolvedValueOnce({
      id: "cart-a",
      userId: userA,
      sessionId: null,
      currency: "INR",
      createdAt: new Date(),
      updatedAt: new Date(),
      items: [
        {
          id: cartItemId,
          cartId: "cart-a",
          variantId,
          quantity: 2,
          unitPriceSnapshot: "400.00",
          createdAt: new Date(),
          updatedAt: new Date(),
          variant: {
            id: variantId,
            sku: "CBL-1",
            name: "2m",
            price: "400.00",
            product: {
              id: "prod-1",
              name: "AUX Cable",
              slug: "aux-cable",
              taxRate: "18.00",
              status: ProductStatus.ACTIVE,
              images: [],
            },
            inventory: { quantityOnHand: 20, quantityReserved: 0 },
          },
        },
      ],
    } as never);

    vi.mocked(cartRepository.findCouponByCode).mockResolvedValueOnce({
      id: "coup-1",
      code: "SAVE10",
      discountType: DiscountType.PERCENTAGE,
      discountValue: "10.00",
      minOrderAmount: "500.00",
      maxDiscountAmount: "200.00",
      usageLimit: 100,
      usageLimitPerUser: 1,
      usedCount: 5,
      startsAt: new Date(Date.now() - 10_000),
      expiresAt: new Date(Date.now() + 100_000),
      isActive: true,
    } as never);

    const res = await request(app)
      .get("/api/v1/cart?couponCode=SAVE10")
      .set("Authorization", `Bearer ${userToken(userA)}`);

    expect(res.status).toBe(200);
    // Subtotal: 2 * 400 = 800.00
    // Discount: 10% = 80.00 (discounted = 720 < 999 -> shipping 79.00)
    // Tax: 18% of 800 = 144.00
    // Grand Total: 720 + 144 + 79 = 943.00
    expect(res.body.data.totals).toEqual({
      subtotal: "800.00",
      discountTotal: "80.00",
      taxTotal: "144.00",
      shippingEstimate: "79.00",
      grandTotal: "943.00",
      couponCode: "SAVE10",
    });
  });

  it("merges guest cart into authenticated user cart after login", async () => {
    vi.mocked(cartRepository.findBySessionId).mockResolvedValueOnce({
      id: "guest-cart",
      userId: null,
      sessionId: "guest-sess-1",
      items: [
        {
          variantId,
          quantity: 3,
          variant: {
            price: "500.00",
            inventory: { quantityOnHand: 10, quantityReserved: 0 },
          },
        },
      ],
    } as never);

    vi.mocked(cartRepository.findByUserId)
      .mockResolvedValueOnce({
        id: "user-cart",
        userId: userA,
        items: [],
      } as never)
      .mockResolvedValueOnce({
        id: "user-cart",
        userId: userA,
        items: [],
      } as never);

    const res = await request(app)
      .post("/api/v1/cart/merge")
      .set("Authorization", `Bearer ${userToken(userA)}`)
      .set("X-Cart-Session", "guest-sess-1");

    expect(res.status).toBe(200);
    expect(cartRepository.upsertCartItem).toHaveBeenCalledWith(
      "user-cart",
      variantId,
      3,
      "500.00",
      expect.anything()
    );
    expect(cartRepository.deleteCart).toHaveBeenCalledWith(
      "guest-cart",
      expect.anything()
    );
  });

  it("moves wishlist item to cart", async () => {
    vi.mocked(wishlistRepository.findItemById).mockResolvedValueOnce({
      id: wishlistItemId,
      wishlistId: "wl-1",
      productId: "prod-1",
      variantId,
      wishlist: { id: "wl-1", userId: userA },
      product: { variants: [{ id: variantId }] },
    } as never);

    vi.mocked(cartRepository.findVariantWithStock).mockResolvedValueOnce({
      id: variantId,
      price: "499.00",
      isActive: true,
      product: { status: ProductStatus.ACTIVE, taxRate: "18.00" },
      inventory: { quantityOnHand: 10, quantityReserved: 0 },
    } as never);

    vi.mocked(cartRepository.findByUserId).mockResolvedValue({
      id: "cart-a",
      userId: userA,
      items: [],
    } as never);
    vi.mocked(wishlistRepository.findDefaultByUserId).mockResolvedValue({
      id: "wl-1",
      userId: userA,
      items: [],
    } as never);

    const res = await request(app)
      .post(`/api/v1/wishlist/items/${wishlistItemId}/move-to-cart`)
      .set("Authorization", `Bearer ${userToken(userA)}`);

    expect(res.status).toBe(200);
    expect(wishlistRepository.deleteItem).toHaveBeenCalledWith(
      wishlistItemId,
      expect.anything()
    );
  });

  it("prevents user B from accessing or modifying user A cart, address, or order", async () => {
    vi.mocked(cartRepository.findCartItemById).mockResolvedValueOnce({
      id: cartItemId,
      cart: { userId: userA, sessionId: null },
      variant: { inventory: { quantityOnHand: 10, quantityReserved: 0 }, price: "100" },
    } as never);
    const cartRes = await request(app)
      .patch(`/api/v1/cart/items/${cartItemId}`)
      .set("Authorization", `Bearer ${userToken(userB)}`)
      .send({ quantity: 2 });
    expect(cartRes.status).toBe(403);

    vi.mocked(customerRepository.findAddressById).mockResolvedValueOnce({
      id: addressId,
      userId: userA,
    } as never);
    const addrRes = await request(app)
      .delete(`/api/v1/customer/addresses/${addressId}`)
      .set("Authorization", `Bearer ${userToken(userB)}`);
    expect(addrRes.status).toBe(403);

    vi.mocked(customerRepository.findOrderById).mockResolvedValueOnce({
      id: orderId,
      userId: userA,
    } as never);
    const orderRes = await request(app)
      .get(`/api/v1/customer/orders/${orderId}`)
      .set("Authorization", `Bearer ${userToken(userB)}`);
    expect(orderRes.status).toBe(403);
  });
});
