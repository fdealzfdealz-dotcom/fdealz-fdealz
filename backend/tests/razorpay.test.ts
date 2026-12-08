import crypto from "crypto";
import { OrderStatus, PaymentProvider, PaymentStatus, RefundStatus } from "@prisma/client";
import jwt from "jsonwebtoken";
import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { createApp } from "../src/app";
import { env } from "../src/config/env";
import { paymentRepository } from "../src/modules/payments/payments.repository";

vi.mock("../src/utils/transaction", () => ({
  withTransaction: vi.fn((fn: (tx: unknown) => Promise<unknown>) => fn({})),
}));

vi.mock("../src/modules/payments/payments.repository", () => ({
  paymentRepository: {
    findOrderWithPayments: vi.fn(),
    findPaymentById: vi.fn(),
    findPaymentByProviderId: vi.fn(),
    updatePayment: vi.fn(),
    createPayment: vi.fn(),
    updateOrderPaymentCaptured: vi.fn(),
    updateOrderPaymentStatus: vi.fn(),
    commitReservedInventoryToSale: vi.fn(),
    findWebhookEventByEventId: vi.fn(),
    createWebhookEvent: vi.fn(),
    markWebhookEventProcessed: vi.fn(),
    createRefund: vi.fn(),
    findRefundByProviderId: vi.fn(),
    updateRefundStatus: vi.fn(),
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

describe("Razorpay Integration", () => {
  const orderId = "11111111-1111-4111-8111-111111111111";
  const paymentId = "22222222-2222-4222-8222-222222222222";
  const rzpOrderId = "order_test_abc123";
  const rzpPaymentId = "pay_test_xyz789";

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("creates Razorpay order and verifies valid payment signature, amount, and stock commit", async () => {
    vi.mocked(paymentRepository.findOrderWithPayments).mockResolvedValueOnce({
      id: orderId,
      orderNumber: "ORD-1001",
      userId: null,
      status: OrderStatus.PENDING,
      paymentStatus: PaymentStatus.PENDING,
      currency: "INR",
      grandTotal: "1180.00",
      items: [],
      payments: [
        {
          id: paymentId,
          provider: PaymentProvider.RAZORPAY,
          status: PaymentStatus.PENDING,
          amount: "1180.00",
          currency: "INR",
        },
      ],
    } as never);

    const createRes = await request(app)
      .post("/api/v1/payments/razorpay/create-order")
      .send({ orderId });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.amountPaise).toBe(118000);
    expect(createRes.body.data.keyId).toBe(env.razorpayKeyId);

    // Verify valid signature
    const signature = crypto
      .createHmac("sha256", env.razorpayKeySecret)
      .update(`${rzpOrderId}|${rzpPaymentId}`)
      .digest("hex");

    vi.mocked(paymentRepository.findOrderWithPayments).mockResolvedValueOnce({
      id: orderId,
      orderNumber: "ORD-1001",
      status: OrderStatus.PENDING,
      paymentStatus: PaymentStatus.PENDING,
      currency: "INR",
      grandTotal: "1180.00",
      items: [
        {
          quantity: 2,
          variant: { inventory: { id: "inv-1" } },
        },
      ],
      payments: [
        {
          id: paymentId,
          provider: PaymentProvider.RAZORPAY,
          status: PaymentStatus.PENDING,
          amount: "1180.00",
          currency: "INR",
          rawResponse: { razorpayOrderId: rzpOrderId },
        },
      ],
    } as never);

    vi.mocked(paymentRepository.updateOrderPaymentCaptured).mockResolvedValueOnce({
      id: orderId,
      status: OrderStatus.CONFIRMED,
      paymentStatus: PaymentStatus.CAPTURED,
    } as never);

    const verifyRes = await request(app)
      .post("/api/v1/payments/razorpay/verify")
      .send({
        orderId,
        razorpayOrderId: rzpOrderId,
        razorpayPaymentId: rzpPaymentId,
        razorpaySignature: signature,
      });

    expect(verifyRes.status).toBe(200);
    expect(verifyRes.body.data.order.paymentStatus).toBe(PaymentStatus.CAPTURED);
    expect(paymentRepository.commitReservedInventoryToSale).toHaveBeenCalledWith(
      "inv-1",
      2,
      "ORD-1001",
      expect.anything()
    );
  });

  it("rejects tampered signature, records failure, and allows retry payment", async () => {
    vi.mocked(paymentRepository.findOrderWithPayments).mockResolvedValueOnce({
      id: orderId,
      orderNumber: "ORD-1001",
      status: OrderStatus.PENDING,
      paymentStatus: PaymentStatus.PENDING,
      currency: "INR",
      grandTotal: "1180.00",
      items: [],
      payments: [
        {
          id: paymentId,
          status: PaymentStatus.PENDING,
          amount: "1180.00",
          currency: "INR",
          rawResponse: { razorpayOrderId: rzpOrderId },
        },
      ],
    } as never);

    const badVerify = await request(app)
      .post("/api/v1/payments/razorpay/verify")
      .send({
        orderId,
        razorpayOrderId: rzpOrderId,
        razorpayPaymentId: rzpPaymentId,
        razorpaySignature: "tampered_signature_value",
      });

    expect(badVerify.status).toBe(400);
    expect(badVerify.body.errors[0].code).toBe("INVALID_SIGNATURE");

    // Record failure/timeout
    vi.mocked(paymentRepository.findOrderWithPayments).mockResolvedValueOnce({
      id: orderId,
      paymentStatus: PaymentStatus.PENDING,
      payments: [{ id: paymentId, status: PaymentStatus.PENDING, rawResponse: {} }],
    } as never);
    vi.mocked(paymentRepository.updateOrderPaymentStatus).mockResolvedValueOnce({
      id: orderId,
      paymentStatus: PaymentStatus.FAILED,
    } as never);

    const failRes = await request(app)
      .post("/api/v1/payments/razorpay/failure")
      .send({ orderId, reason: "Gateway timeout" });
    expect(failRes.status).toBe(200);
    expect(failRes.body.data.paymentStatus).toBe(PaymentStatus.FAILED);

    // Retry payment
    vi.mocked(paymentRepository.findOrderWithPayments).mockResolvedValueOnce({
      id: orderId,
      orderNumber: "ORD-1001",
      status: OrderStatus.PENDING,
      paymentStatus: PaymentStatus.FAILED,
      currency: "INR",
      grandTotal: "1180.00",
      payments: [],
    } as never);

    const retryRes = await request(app).post(
      `/api/v1/payments/razorpay/${orderId}/retry`
    );
    expect(retryRes.status).toBe(200);
    expect(retryRes.body.data.razorpayOrderId).toBeDefined();
  });

  it("verifies raw-body webhook signature and prevents duplicate webhook processing", async () => {
    const payload = {
      event: "payment.captured",
      payload: {
        payment: {
          entity: {
            id: rzpPaymentId,
            order_id: rzpOrderId,
            amount: 118000,
            currency: "INR",
            method: "upi",
          },
        },
      },
    };
    const rawStr = JSON.stringify(payload);
    const webhookSig = crypto
      .createHmac("sha256", env.razorpayWebhookSecret)
      .update(rawStr)
      .digest("hex");

    // First delivery
    vi.mocked(paymentRepository.findWebhookEventByEventId).mockResolvedValueOnce(
      null
    );
    vi.mocked(paymentRepository.createWebhookEvent).mockResolvedValueOnce({
      id: "wh-1",
    } as never);
    vi.mocked(paymentRepository.findPaymentByProviderId).mockResolvedValueOnce({
      id: paymentId,
      orderId,
      status: PaymentStatus.PENDING,
    } as never);

    const firstWh = await request(app)
      .post("/api/v1/payments/razorpay/webhook")
      .set("Content-Type", "application/json")
      .set("x-razorpay-event-id", "evt_unique_1")
      .set("x-razorpay-signature", webhookSig)
      .send(rawStr);

    expect(firstWh.status).toBe(200);
    expect(firstWh.body.data.duplicate).toBe(false);

    // Duplicate delivery
    vi.mocked(paymentRepository.findWebhookEventByEventId).mockResolvedValueOnce({
      id: "wh-1",
      eventId: "evt_unique_1",
    } as never);

    const dupWh = await request(app)
      .post("/api/v1/payments/razorpay/webhook")
      .set("Content-Type", "application/json")
      .set("x-razorpay-event-id", "evt_unique_1")
      .set("x-razorpay-signature", webhookSig)
      .send(rawStr);

    expect(dupWh.status).toBe(200);
    expect(dupWh.body.data.duplicate).toBe(true);
    expect(paymentRepository.createWebhookEvent).toHaveBeenCalledTimes(1);
  });

  it("initiates partial refund and reconciles refund status", async () => {
    vi.mocked(paymentRepository.findPaymentById).mockResolvedValueOnce({
      id: paymentId,
      orderId,
      status: PaymentStatus.CAPTURED,
      amount: "1180.00",
      providerPaymentId: rzpPaymentId,
      refunds: [],
    } as never);
    vi.mocked(paymentRepository.createRefund).mockResolvedValueOnce({
      id: "ref-1",
      amount: "500.00",
      status: RefundStatus.SUCCEEDED,
    } as never);

    const refundRes = await request(app)
      .post(`/api/v1/admin/payments/${paymentId}/refund`)
      .set("Authorization", `Bearer ${orderManagerToken()}`)
      .send({ amount: 500, reason: "Partial item return" });

    expect(refundRes.status).toBe(201);
    expect(paymentRepository.updatePayment).toHaveBeenCalledWith(
      paymentId,
      { status: PaymentStatus.PARTIALLY_REFUNDED },
      expect.anything()
    );
  });
});
