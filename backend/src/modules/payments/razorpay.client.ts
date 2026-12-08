import crypto from "crypto";
import Razorpay from "razorpay";
import { env } from "../../config/env";

const razorpayInstance = new Razorpay({
  key_id: env.razorpayKeyId,
  key_secret: env.razorpayKeySecret,
});

function isTestPlaceholderKey(): boolean {
  return (
    env.razorpayKeyId === "rzp_test_dev_key_id" ||
    env.razorpayKeyId.includes("change_me")
  );
}

export const razorpayGateway = {
  async createOrder(params: {
    amountPaise: number;
    currency: string;
    receipt: string;
  }): Promise<{ id: string; amount: number; currency: string; status: string }> {
    // In local dev without live Razorpay test keys, return a deterministic test-mode order
    if (isTestPlaceholderKey()) {
      return {
        id: `order_test_${crypto.randomBytes(8).toString("hex")}`,
        amount: params.amountPaise,
        currency: params.currency,
        status: "created",
      };
    }

    const order = await razorpayInstance.orders.create({
      amount: params.amountPaise,
      currency: params.currency,
      receipt: params.receipt,
      payment_capture: true,
    });

    return {
      id: order.id,
      amount: Number(order.amount),
      currency: order.currency,
      status: order.status,
    };
  },

  async createRefund(params: {
    providerPaymentId: string;
    amountPaise: number;
    notes?: Record<string, string>;
  }): Promise<{ id: string; status: string }> {
    if (isTestPlaceholderKey()) {
      return {
        id: `rfnd_test_${crypto.randomBytes(8).toString("hex")}`,
        status: "processed",
      };
    }

    const refund = await razorpayInstance.payments.refund(
      params.providerPaymentId,
      {
        amount: params.amountPaise,
        notes: params.notes,
      }
    );

    return {
      id: refund.id,
      status: refund.status ?? "processed",
    };
  },
};

export function verifyRazorpayPaymentSignature(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
}): boolean {
  const expected = crypto
    .createHmac("sha256", env.razorpayKeySecret)
    .update(`${params.razorpayOrderId}|${params.razorpayPaymentId}`)
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(params.razorpaySignature, "utf8");

  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}

export function verifyRazorpayWebhookSignature(
  rawBody: Buffer,
  signature: string
): boolean {
  const expected = crypto
    .createHmac("sha256", env.razorpayWebhookSecret)
    .update(rawBody)
    .digest("hex");

  const expectedBuf = Buffer.from(expected, "utf8");
  const actualBuf = Buffer.from(signature, "utf8");

  if (expectedBuf.length !== actualBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, actualBuf);
}
