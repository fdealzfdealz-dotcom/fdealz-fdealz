import {
  OrderStatus,
  PaymentProvider,
  PaymentStatus,
  ProductStatus,
} from "@prisma/client";
import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { env } from "../src/config/env";
import { cartRepository } from "../src/modules/cart/cart.repository";
import { checkoutService } from "../src/modules/checkout/checkout.service";
import { inventoryRepository } from "../src/modules/inventory/inventory.repository";
import { inventoryService } from "../src/modules/inventory/inventory.service";
import { orderRepository } from "../src/modules/orders/orders.repository";
import { AppError } from "../src/utils/AppError";

vi.mock("../src/utils/sequence", () => ({
  nextSequenceNumber: vi.fn().mockResolvedValue("ORD-001"),
}));

vi.mock("../src/utils/transaction", () => ({
  withTransaction: vi.fn((fn: (tx: unknown) => Promise<unknown>) => fn({})),
}));

vi.mock("../src/modules/cart/cart.repository", () => ({
  cartRepository: {
    findByUserId: vi.fn(),
    findBySessionId: vi.fn(),
    findCouponByCode: vi.fn(),
  },
}));

vi.mock("../src/modules/inventory/inventory.repository", () => ({
  inventoryRepository: {
    findMany: vi.fn(),
    count: vi.fn(),
    findAllForReport: vi.fn(),
    findByVariantId: vi.fn(),
    findBySku: vi.fn(),
    findHistoryByInventoryId: vi.fn(),
    reserveStockConditionally: vi.fn(),
    releaseReservedStock: vi.fn(),
    finalizeReservedStock: vi.fn(),
    restoreSoldStock: vi.fn(),
    updateOnHand: vi.fn(),
    createMovement: vi.fn(),
    findExpiredPendingOrders: vi.fn(),
    markOrderExpiredCancelled: vi.fn(),
  },
}));

vi.mock("../src/modules/checkout/checkout.repository", async () => {
  const { inventoryRepository: invRepo } = await import(
    "../src/modules/inventory/inventory.repository"
  );
  return {
    checkoutRepository: {
      findOrderByIdempotencyKey: vi.fn().mockResolvedValue(null),
      reserveInventory: (
        inventoryId: string,
        quantity: number,
        orderNumber: string,
        userId?: string,
        db?: unknown
      ) =>
        invRepo.reserveStockConditionally(
          inventoryId,
          quantity,
          orderNumber,
          userId,
          db as never
        ),
      createOrder: vi.fn().mockImplementation((data: { orderNumber: string }) => ({
        id: `ord-${data.orderNumber}`,
        orderNumber: data.orderNumber,
        status: OrderStatus.PENDING,
        paymentStatus: PaymentStatus.PENDING,
      })),
      incrementCouponUsage: vi.fn(),
      clearCartItems: vi.fn(),
    },
  };
});

vi.mock("../src/modules/orders/orders.repository", () => ({
  orderRepository: {
    findMany: vi.fn(),
    findById: vi.fn(),
    updateStatus: vi.fn(),
    createShipment: vi.fn(),
  },
}));

const app = createApp();

function orderManagerToken() {
  return jwt.sign(
    {
      sub: "admin-om",
      email: "om@example.com",
      roles: ["ORDER_MANAGER"],
      permissions: ["orders:read", "orders:write"],
    },
    env.jwtAccessSecret,
    { expiresIn: "15m" }
  );
}

describe("Inventory Concurrency & Order Management", () => {
  const orderId = "11111111-1111-4111-8111-111111111111";

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("prevents overselling when two customers simultaneously purchase the last available unit", async () => {
    let quantityOnHand = 1;
    let quantityReserved = 0;

    // Simulate PostgreSQL conditional atomic row update
    vi.mocked(inventoryRepository.reserveStockConditionally).mockImplementation(
      async (_invId, qty) => {
        if (quantityOnHand - quantityReserved < qty) {
          throw new AppError(
            "Insufficient available stock (oversell prevented).",
            409,
            [{ field: "quantity", message: "Out of stock", code: "OUT_OF_STOCK" }]
          );
        }
        quantityReserved += qty;
        return {} as never;
      }
    );

    vi.mocked(cartRepository.findBySessionId).mockImplementation(
      async (sessionId) =>
        ({
          id: `cart-${sessionId}`,
          userId: null,
          sessionId,
          items: [
            {
              id: `ci-${sessionId}`,
              variantId: "var-last-unit",
              quantity: 1,
              variant: {
                id: "var-last-unit",
                sku: "LAST-1",
                name: "Last Unit",
                price: "500.00",
                isActive: true,
                product: {
                  id: "prod-1",
                  name: "Switchgear",
                  slug: "switchgear",
                  taxRate: "18.00",
                  status: ProductStatus.ACTIVE,
                  images: [],
                },
                inventory: {
                  id: "inv-last",
                  quantityOnHand,
                  quantityReserved,
                },
              },
            },
          ],
        }) as never
    );

    const address = {
      fullName: "Buyer",
      mobile: "9876543210",
      email: "buyer@example.com",
      houseNumber: "10",
      street: "Main St",
      area: "Koramangala",
      city: "Bengaluru",
      state: "Karnataka",
      pinCode: "560034",
    };

    const [first, second] = await Promise.allSettled([
      checkoutService.confirm(
        { sessionId: "sess-1" },
        {
          address,
          paymentMethod: PaymentProvider.RAZORPAY,
          idempotencyKey: "idem-concurrent-1",
        }
      ),
      checkoutService.confirm(
        { sessionId: "sess-2" },
        {
          address,
          paymentMethod: PaymentProvider.RAZORPAY,
          idempotencyKey: "idem-concurrent-2",
        }
      ),
    ]);

    const fulfilled = [first, second].filter((r) => r.status === "fulfilled");
    const rejected = [first, second].filter((r) => r.status === "rejected");

    expect(fulfilled).toHaveLength(1);
    expect(rejected).toHaveLength(1);
    expect((rejected[0] as PromiseRejectedResult).reason.statusCode).toBe(409);
    expect(quantityReserved).toBe(1);
  });

  it("releases reserved stock for expired checkouts", async () => {
    vi.mocked(inventoryRepository.findExpiredPendingOrders).mockResolvedValueOnce(
      [
        {
          id: orderId,
          orderNumber: "ORD-EXPIRED",
          items: [
            {
              quantity: 2,
              variant: { inventory: { id: "inv-1" } },
            },
          ],
        },
      ] as never
    );

    const result = await inventoryService.releaseExpiredCheckouts();
    expect(result.releasedOrdersCount).toBe(1);
    expect(inventoryRepository.releaseReservedStock).toHaveBeenCalledWith(
      "inv-1",
      2,
      "ORD-EXPIRED",
      expect.any(String),
      undefined,
      expect.anything()
    );
    expect(inventoryRepository.markOrderExpiredCancelled).toHaveBeenCalledWith(
      orderId,
      expect.anything()
    );
  });

  it("restores sold stock on paid order cancellation and generates GST invoice", async () => {
    vi.mocked(orderRepository.findById).mockResolvedValue({
      id: orderId,
      orderNumber: "ORD-2026",
      status: OrderStatus.CONFIRMED,
      paymentStatus: PaymentStatus.CAPTURED,
      currency: "INR",
      subtotal: "1000.00",
      discountTotal: "0.00",
      taxTotal: "180.00",
      shippingTotal: "0.00",
      grandTotal: "1180.00",
      shippingAddressSnapshot: { fullName: "Ravi Kumar" },
      billingAddressSnapshot: { fullName: "Ravi Kumar" },
      user: { email: "ravi@example.com", firstName: "Ravi", phone: "9876543210" },
      guestEmail: null,
      guestPhone: null,
      items: [
        {
          sku: "CBL-1",
          productName: "Copper Cable",
          variantName: "2m",
          quantity: 2,
          unitPrice: "500.00",
          taxAmount: "180.00",
          totalPrice: "1180.00",
          variant: { inventory: { id: "inv-1" } },
        },
      ],
    } as never);

    vi.mocked(orderRepository.updateStatus).mockResolvedValueOnce({
      id: orderId,
      status: OrderStatus.CANCELLED,
    } as never);

    const cancelRes = await request(app)
      .post(`/api/v1/admin/orders/${orderId}/cancel`)
      .set("Authorization", `Bearer ${orderManagerToken()}`)
      .send({ reason: "Customer requested cancellation" });

    expect(cancelRes.status).toBe(200);
    expect(inventoryRepository.restoreSoldStock).toHaveBeenCalledWith(
      "inv-1",
      2,
      "ORD-2026",
      "admin-om",
      expect.anything()
    );

    const invRes = await request(app)
      .get(`/api/v1/admin/orders/${orderId}/invoice`)
      .set("Authorization", `Bearer ${orderManagerToken()}`);

    expect(invRes.status).toBe(200);
    expect(invRes.body.data.invoiceNumber).toBe("INV-ORD-2026");
    expect(invRes.body.data.totals.grandTotal).toBe("1180.00");
  });
});
