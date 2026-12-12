import {
  OrderStatus,
  PaymentStatus,
  RefundStatus,
  ReturnStatus,
  ReviewStatus,
} from "@prisma/client";
import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { env } from "../src/config/env";
import { paymentService } from "../src/modules/payments/payments.service";
import { returnsRepository } from "../src/modules/returns/returns.repository";
import { reviewsRepository } from "../src/modules/reviews/reviews.repository";

vi.mock("../src/utils/sequence", () => ({
  nextSequenceNumber: vi.fn().mockResolvedValue("RET-001"),
}));

vi.mock("../src/utils/transaction", () => ({
  withTransaction: vi.fn((fn: (tx: unknown) => Promise<unknown>) => fn({})),
}));

vi.mock("../src/modules/payments/payments.service", () => ({
  paymentService: {
    initiateRefund: vi.fn(),
  },
}));

vi.mock("../src/modules/returns/returns.repository", () => ({
  returnsRepository: {
    findMany: vi.fn(),
    findById: vi.fn(),
    findOrderForReturn: vi.fn(),
    findReturnWindowSetting: vi.fn(),
    upsertReturnWindowSetting: vi.fn(),
    createReturn: vi.fn(),
    updateReturn: vi.fn(),
  },
}));

vi.mock("../src/modules/reviews/reviews.repository", () => ({
  reviewsRepository: {
    findMany: vi.fn(),
    findApprovedByProductSlug: vi.fn(),
    findById: vi.fn(),
    findDeliveredOrderForProduct: vi.fn(),
    upsertCustomerReview: vi.fn(),
    moderate: vi.fn(),
  },
}));

const app = createApp();

function customerToken(userId: string) {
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

function customerSupportToken() {
  return jwt.sign(
    {
      sub: "admin-cs",
      email: "cs@example.com",
      roles: ["CUSTOMER_SUPPORT"],
      permissions: ["orders:read", "orders:write", "catalog:read", "catalog:write"],
    },
    env.jwtAccessSecret,
    { expiresIn: "15m" }
  );
}

describe("After-Sales Management (Returns, Refunds & Reviews)", () => {
  const userA = "11111111-1111-4111-8111-111111111111";
  const userB = "22222222-2222-4222-8222-222222222222";
  const orderId = "33333333-3333-4333-8333-333333333333";
  const orderItemId = "44444444-4444-4444-8444-444444444444";
  const returnId = "55555555-5555-4555-8555-555555555555";
  const productId = "66666666-6666-4666-8666-666666666666";
  const reviewId = "77777777-7777-4777-8777-777777777777";

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("enforces ownership, delivery status, product eligibility, and return window on return requests", async () => {
    // 1. Non-owner blocked -> 403
    vi.mocked(returnsRepository.findOrderForReturn).mockResolvedValueOnce({
      id: orderId,
      userId: userA,
      status: OrderStatus.DELIVERED,
      items: [],
      shipments: [],
    } as never);

    const nonOwner = await request(app)
      .post("/api/v1/customer/returns")
      .set("Authorization", `Bearer ${customerToken(userB)}`)
      .send({
        orderId,
        reason: "Defective cable",
        items: [{ orderItemId, quantity: 1 }],
      });
    expect(nonOwner.status).toBe(403);

    // 2. Non-returnable product blocked -> 400 NOT_RETURNABLE
    vi.mocked(returnsRepository.findOrderForReturn).mockResolvedValueOnce({
      id: orderId,
      userId: userA,
      status: OrderStatus.DELIVERED,
      placedAt: new Date(),
      shipments: [{ deliveredAt: new Date() }],
      items: [
        {
          id: orderItemId,
          productName: "Cut-to-Length Wire",
          quantity: 1,
          product: { isReturnable: false, returnWindowDays: null },
        },
      ],
    } as never);
    vi.mocked(returnsRepository.findReturnWindowSetting).mockResolvedValueOnce(null);

    const notReturnable = await request(app)
      .post("/api/v1/customer/returns")
      .set("Authorization", `Bearer ${customerToken(userA)}`)
      .send({
        orderId,
        reason: "Changed mind",
        items: [{ orderItemId, quantity: 1 }],
      });
    expect(notReturnable.status).toBe(400);
    expect(notReturnable.body.errors[0].code).toBe("NOT_RETURNABLE");

    // 3. Expired return window -> 400 RETURN_WINDOW_EXPIRED
    const tenDaysAgo = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
    vi.mocked(returnsRepository.findOrderForReturn).mockResolvedValueOnce({
      id: orderId,
      userId: userA,
      status: OrderStatus.DELIVERED,
      placedAt: tenDaysAgo,
      shipments: [{ deliveredAt: tenDaysAgo }],
      items: [
        {
          id: orderItemId,
          productName: "Speaker",
          quantity: 1,
          product: { isReturnable: true, returnWindowDays: 7 },
        },
      ],
    } as never);
    vi.mocked(returnsRepository.findReturnWindowSetting).mockResolvedValueOnce(null);

    const expiredRes = await request(app)
      .post("/api/v1/customer/returns")
      .set("Authorization", `Bearer ${customerToken(userA)}`)
      .send({
        orderId,
        reason: "Stopped working",
        items: [{ orderItemId, quantity: 1 }],
      });
    expect(expiredRes.status).toBe(400);
    expect(expiredRes.body.errors[0].code).toBe("RETURN_WINDOW_EXPIRED");
  });

  it("blocks refund before inspection passes, and initiates provider refund after inspection", async () => {
    // Inspection failed -> refund blocked
    vi.mocked(returnsRepository.findById).mockResolvedValueOnce({
      id: returnId,
      status: ReturnStatus.ITEM_RECEIVED,
      inspectionPassed: false,
      order: { payments: [{ id: "pay-1", status: PaymentStatus.CAPTURED }] },
    } as never);

    const ineligible = await request(app)
      .post(`/api/v1/admin/returns/${returnId}/refund`)
      .set("Authorization", `Bearer ${customerSupportToken()}`)
      .send({ amount: 500, reason: "Damaged" });

    expect(ineligible.status).toBe(400);
    expect(ineligible.body.errors[0].code).toBe("REFUND_INELIGIBLE");

    // Inspection passed -> delegates to paymentService.initiateRefund and marks REFUNDED on SUCCEEDED
    vi.mocked(returnsRepository.findById).mockResolvedValueOnce({
      id: returnId,
      status: ReturnStatus.ITEM_RECEIVED,
      inspectionPassed: true,
      order: { payments: [{ id: "pay-1", status: PaymentStatus.CAPTURED }] },
    } as never);
    vi.mocked(paymentService.initiateRefund).mockResolvedValueOnce({
      id: "ref-1",
      status: RefundStatus.SUCCEEDED,
    } as never);

    const refundRes = await request(app)
      .post(`/api/v1/admin/returns/${returnId}/refund`)
      .set("Authorization", `Bearer ${customerSupportToken()}`)
      .send({ amount: 500, reason: "Approved return" });

    expect(refundRes.status).toBe(201);
    expect(returnsRepository.updateReturn).toHaveBeenCalledWith(
      returnId,
      expect.objectContaining({ status: ReturnStatus.REFUNDED })
    );
  });

  it("submits verified purchase review and supports admin moderation", async () => {
    vi.mocked(reviewsRepository.findDeliveredOrderForProduct).mockResolvedValueOnce({
      id: orderId,
    });
    vi.mocked(reviewsRepository.upsertCustomerReview).mockResolvedValueOnce({
      id: reviewId,
      rating: 5,
      isVerifiedPurchase: true,
      status: ReviewStatus.PENDING,
    } as never);

    const submitRes = await request(app)
      .post("/api/v1/customer/reviews")
      .set("Authorization", `Bearer ${customerToken(userA)}`)
      .send({
        productId,
        rating: 5,
        title: "Great audio cable",
        comment: "Zero noise",
        images: ["https://example.com/rev.jpg"],
      });

    expect(submitRes.status).toBe(201);
    expect(submitRes.body.data.isVerifiedPurchase).toBe(true);
    expect(submitRes.body.data.status).toBe(ReviewStatus.PENDING);

    // Admin approves review
    vi.mocked(reviewsRepository.findById).mockResolvedValueOnce({
      id: reviewId,
    } as never);
    vi.mocked(reviewsRepository.moderate).mockResolvedValueOnce({
      id: reviewId,
      status: ReviewStatus.APPROVED,
    } as never);

    const modRes = await request(app)
      .patch(`/api/v1/admin/reviews/${reviewId}/moderate`)
      .set("Authorization", `Bearer ${customerSupportToken()}`)
      .send({ status: ReviewStatus.APPROVED });

    expect(modRes.status).toBe(200);
    expect(modRes.body.data.status).toBe(ReviewStatus.APPROVED);
  });
});
