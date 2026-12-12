import { OrderStatus, PaymentProvider, PaymentStatus, ProductStatus } from "@prisma/client";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { cartRepository } from "../src/modules/cart/cart.repository";
import { checkoutRepository } from "../src/modules/checkout/checkout.repository";
import { assertValidOrderTransition } from "../src/modules/orders/orderStateMachine";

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

vi.mock("../src/modules/checkout/checkout.repository", () => ({
  checkoutRepository: {
    findOrderByIdempotencyKey: vi.fn(),
    reserveInventory: vi.fn(),
    createOrder: vi.fn(),
    incrementCouponUsage: vi.fn(),
    clearCartItems: vi.fn(),
  },
}));

const app = createApp();

const validAddress = {
  fullName: "Ravi Kumar",
  mobile: "9876543210",
  email: "ravi@example.com",
  houseNumber: "42B",
  street: "MG Road",
  area: "Indiranagar",
  landmark: "Near Metro",
  city: "Bengaluru",
  state: "Karnataka",
  pinCode: "560038",
};

function makeCart(availableStock = 10, quantity = 2) {
  return {
    id: "cart-guest-1",
    userId: null,
    sessionId: "guest-sess-1",
    items: [
      {
        id: "ci-1",
        variantId: "var-1",
        quantity,
        variant: {
          id: "var-1",
          sku: "CBL-2M",
          name: "2m Black",
          price: "500.00",
          isActive: true,
          product: {
            id: "prod-1",
            name: "AUX Cable",
            slug: "aux-cable",
            taxRate: "18.00",
            status: ProductStatus.ACTIVE,
            images: [],
          },
          inventory: {
            id: "inv-1",
            quantityOnHand: availableStock,
            quantityReserved: 0,
          },
        },
      },
    ],
  };
}

describe("Indian Checkout & Order State Machine", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects invalid Indian mobile and PIN code", async () => {
    const res = await request(app)
      .post("/api/v1/checkout/preview")
      .set("X-Cart-Session", "guest-sess-1")
      .send({
        address: {
          ...validAddress,
          mobile: "12345",
          pinCode: "00012",
        },
      });

    expect(res.status).toBe(400);
    expect(res.body.message).toBe("Validation failed");
  });

  it("rejects unserviceable PIN codes", async () => {
    vi.mocked(cartRepository.findBySessionId).mockResolvedValueOnce(
      makeCart(10, 2) as never
    );

    const res = await request(app)
      .post("/api/v1/checkout/preview")
      .set("X-Cart-Session", "guest-sess-1")
      .send({
        address: { ...validAddress, pinCode: "999001" },
      });

    expect(res.status).toBe(400);
    expect(res.body.errors[0].code).toBe("PIN_NOT_SERVICEABLE");
  });

  it("rejects checkout when inventory is insufficient", async () => {
    vi.mocked(cartRepository.findBySessionId).mockResolvedValueOnce(
      makeCart(1, 3) as never
    );

    const res = await request(app)
      .post("/api/v1/checkout/preview")
      .set("X-Cart-Session", "guest-sess-1")
      .send({ address: validAddress });

    expect(res.status).toBe(400);
    expect(res.body.errors[0].code).toBe("OUT_OF_STOCK");
  });

  it("rejects expired checkout sessions", async () => {
    const expiredIso = new Date(Date.now() - 60_000).toISOString();
    const res = await request(app)
      .post("/api/v1/checkout/confirm")
      .set("X-Cart-Session", "guest-sess-1")
      .set("Idempotency-Key", "idem-expired-12345")
      .send({
        address: validAddress,
        paymentMethod: PaymentProvider.RAZORPAY,
        checkoutExpiresAt: expiredIso,
      });

    expect(res.status).toBe(400);
    expect(res.body.errors[0].code).toBe("CHECKOUT_EXPIRED");
  });

  it("prevents duplicate orders via idempotency and reserves stock without marking paid", async () => {
    const createdOrder = {
      id: "ord-1",
      orderNumber: "ORD-123",
      idempotencyKey: "idem-key-12345678",
      status: OrderStatus.PENDING,
      paymentStatus: PaymentStatus.PENDING,
      grandTotal: "1180.00",
    };

    // 1. First confirm creates order and reserves stock
    vi.mocked(checkoutRepository.findOrderByIdempotencyKey).mockResolvedValueOnce(
      null
    );
    vi.mocked(cartRepository.findBySessionId).mockResolvedValueOnce(
      makeCart(10, 2) as never
    );
    vi.mocked(checkoutRepository.createOrder).mockResolvedValueOnce(
      createdOrder as never
    );

    const firstRes = await request(app)
      .post("/api/v1/checkout/confirm")
      .set("X-Cart-Session", "guest-sess-1")
      .set("Idempotency-Key", "idem-key-12345678")
      .send({
        address: validAddress,
        paymentMethod: PaymentProvider.RAZORPAY,
      });

    expect(firstRes.status).toBe(201);
    expect(firstRes.body.data.paymentStatus).toBe(PaymentStatus.PENDING);
    expect(checkoutRepository.reserveInventory).toHaveBeenCalledTimes(1);

    // 2. Duplicate confirm with same key returns existing order without reserving again
    vi.mocked(checkoutRepository.findOrderByIdempotencyKey).mockResolvedValueOnce(
      createdOrder as never
    );

    const dupRes = await request(app)
      .post("/api/v1/checkout/confirm")
      .set("X-Cart-Session", "guest-sess-1")
      .set("Idempotency-Key", "idem-key-12345678")
      .send({
        address: validAddress,
        paymentMethod: PaymentProvider.RAZORPAY,
      });

    expect(dupRes.status).toBe(201);
    expect(dupRes.body.data.id).toBe("ord-1");
    expect(checkoutRepository.reserveInventory).toHaveBeenCalledTimes(1);
  });

  it("enforces valid order state machine transitions", () => {
    expect(() =>
      assertValidOrderTransition(OrderStatus.PENDING, OrderStatus.CONFIRMED)
    ).not.toThrow();

    expect(() =>
      assertValidOrderTransition(OrderStatus.PENDING, OrderStatus.DELIVERED)
    ).toThrow(/Invalid order state transition/);
  });
});
