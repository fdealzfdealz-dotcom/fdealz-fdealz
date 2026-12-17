import { trackAnalyticsEvent } from "@/components/analytics/GoogleAnalytics";
import { ApiClientError, paymentService } from "@/services";
import type { OrderDetail } from "@/types/order";
import { env } from "./env";

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (res: unknown) => void) => void;
    };
  }
}

function loadRazorpayScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export interface PaymentResult {
  order: OrderDetail;
  /** Why the order is still unpaid, for the customer. */
  error: string | null;
}

/**
 * Opens Razorpay for an unpaid order and resolves once it is paid or the
 * customer closes the window. Never rejects: the order exists either way.
 */
export async function payForOrder(order: OrderDetail): Promise<PaymentResult> {
  try {
    const [loaded, response] = await Promise.all([
      loadRazorpayScript(),
      paymentService.createRazorpayOrder(order.id),
    ]);
    const session = response.data;
    const Razorpay = window.Razorpay;
    if (!loaded || !Razorpay || !session) {
      return {
        order,
        error: "The payment window could not be opened. Please try again.",
      };
    }

    return await new Promise<PaymentResult>((resolve) => {
      let current = order;
      let paying = false;
      const address = order.shippingAddressSnapshot;
      const razorpay = new Razorpay({
        key: session.keyId,
        amount: session.amountPaise,
        currency: session.currency,
        name: env.appName,
        theme: { color: "#0f766e" },
        description: `Order ${session.orderNumber}`,
        order_id: session.razorpayOrderId,
        prefill: {
          name: address.fullName,
          email: address.email,
          contact: address.mobile,
        },
        modal: {
          ondismiss: () => {
            // Razorpay also closes the window after a successful payment
            if (paying) return;
            resolve({
              order: current,
              error:
                current.paymentStatus === "FAILED"
                  ? "The payment did not go through. You have not lost your order; please try again."
                  : "The payment was not completed. You can pay now to confirm your order.",
            });
          },
        },
        handler: async (paid: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          paying = true;
          try {
            const { data } = await paymentService.verifyRazorpayPayment({
              orderId: order.id,
              razorpayOrderId: paid.razorpay_order_id,
              razorpayPaymentId: paid.razorpay_payment_id,
              razorpaySignature: paid.razorpay_signature,
            });
            // Paid: the order now has its real ORD number
            const paidOrder = {
              ...current,
              orderNumber: data?.order.orderNumber ?? current.orderNumber,
              status: data?.order.status ?? "CONFIRMED",
              paymentStatus: data?.order.paymentStatus ?? "CAPTURED",
            };
            trackPurchase(paidOrder);
            resolve({ order: paidOrder, error: null });
          } catch {
            resolve({
              order: current,
              error: `We could not confirm your payment yet. If money was taken, do not pay again: contact us with payment ID ${paid.razorpay_payment_id}.`,
            });
          }
        },
      });
      // The customer can still retry inside the window, so keep waiting
      razorpay.on("payment.failed", () => {
        current = { ...current, paymentStatus: "FAILED" };
        paymentService
          .recordFailure(order.id, "Razorpay payment failed")
          .catch(() => {});
      });
      razorpay.open();
    });
  } catch (err) {
    return {
      order,
      error:
        err instanceof ApiClientError && err.status > 0 && err.status < 500
          ? err.message
          : "The payment service is not available right now. Your order is saved; please try paying again in a moment.",
    };
  }
}

export function trackPurchase(order: OrderDetail): void {
  trackAnalyticsEvent("purchase", {
    transaction_id: order.orderNumber,
    currency: "INR",
    value: Number(order.grandTotal),
  });
}
