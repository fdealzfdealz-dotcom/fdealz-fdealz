"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { Container } from "@/components";
import { SiteFooter } from "@/components/navigation/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { trackAnalyticsEvent } from "@/components/analytics/GoogleAnalytics";
import { ApiClientError, checkoutService, paymentService } from "@/services";
import type {
  CheckoutPreviewResponse,
  IndianAddressForm,
} from "@/services/checkoutService";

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
    if (typeof window !== "undefined" && window.Razorpay) {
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

export default function CheckoutPage() {
  const [address, setAddress] = useState<IndianAddressForm>({
    fullName: "",
    mobile: "",
    email: "",
    houseNumber: "",
    street: "",
    area: "",
    landmark: "",
    city: "",
    state: "",
    pinCode: "",
  });
  const [couponCode, setCouponCode] = useState("");
  const [paymentMethod, setPaymentMethod] = useState<
    "RAZORPAY" | "STRIPE" | "COD" | "BANK_TRANSFER"
  >("RAZORPAY");
  const [preview, setPreview] = useState<CheckoutPreviewResponse | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<{
    id: string;
    orderNumber: string;
    status: string;
    paymentStatus: string;
    grandTotal: string;
  } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function updateField(key: keyof IndianAddressForm, value: string) {
    setAddress((prev) => ({ ...prev, [key]: value }));
  }

  async function handlePreview(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await checkoutService.preview(
        address,
        couponCode.trim() || undefined
      );
      setPreview(res.data ?? null);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Checkout preview failed"
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function launchRazorpayCheckout(order: {
    id: string;
    orderNumber: string;
    status: string;
    paymentStatus: string;
    grandTotal: string;
  }) {
    const loaded = await loadRazorpayScript();
    if (!loaded || !window.Razorpay) {
      setError("Unable to load Razorpay Checkout SDK. You can retry payment below.");
      return;
    }

    const rzpRes = await paymentService.createRazorpayOrder(order.id);
    const session = rzpRes.data;
    if (!session) return;

    const rzp = new window.Razorpay({
      key: session.keyId,
      amount: session.amountPaise,
      currency: session.currency,
      name: "Electrical Ecommerce",
      description: `Order ${session.orderNumber}`,
      order_id: session.razorpayOrderId,
      prefill: {
        name: address.fullName,
        email: address.email,
        contact: address.mobile,
      },
      handler: async (response: {
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }) => {
        try {
          const verified = await paymentService.verifyRazorpayPayment({
            orderId: order.id,
            razorpayOrderId: response.razorpay_order_id,
            razorpayPaymentId: response.razorpay_payment_id,
            razorpaySignature: response.razorpay_signature,
          });
          if (verified.data?.order) {
            setConfirmedOrder((prev) =>
              prev
                ? {
                    ...prev,
                    status: verified.data!.order.status,
                    paymentStatus: verified.data!.order.paymentStatus,
                  }
                : prev
            );
            trackAnalyticsEvent("purchase", {
              transaction_id: order.orderNumber,
              currency: "INR",
              value: Number(order.grandTotal),
            });
          }
        } catch (err) {
          setError(
            err instanceof ApiClientError
              ? err.message
              : "Payment signature verification failed"
          );
        }
      },
    });

    rzp.on("payment.failed", async () => {
      await paymentService.recordFailure(order.id, "Razorpay payment failed");
      setConfirmedOrder((prev) =>
        prev ? { ...prev, paymentStatus: "FAILED" } : prev
      );
      setError("Payment failed. You can retry payment.");
    });

    rzp.open();
  }

  async function handleConfirmOrder() {
    setError(null);
    setSubmitting(true);
    try {
      const idempotencyKey =
        typeof crypto !== "undefined" && crypto.randomUUID
          ? crypto.randomUUID()
          : `idem-${Date.now()}`;

      const res = await checkoutService.confirm({
        address,
        paymentMethod,
        couponCode: couponCode.trim() || undefined,
        idempotencyKey,
        checkoutExpiresAt: preview?.checkoutExpiresAt,
      });
      const order = res.data ?? null;
      setConfirmedOrder(order);

      if (order && paymentMethod === "RAZORPAY") {
        await launchRazorpayCheckout(order);
      } else if (order) {
        trackAnalyticsEvent("purchase", {
          transaction_id: order.orderNumber,
          currency: "INR",
          value: Number(order.grandTotal),
        });
      }
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Order confirmation failed"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-white">
      <SiteHeader />
      <Container className="max-w-6xl py-10">
        <h1 className="text-2xl font-bold text-slate-900">Checkout</h1>

        {error && (
          <div className="mt-4 rounded-md bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {confirmedOrder ? (
          <div className="mt-6 rounded-xl border border-emerald-200 bg-emerald-50 p-8">
            <h2 className="text-xl font-bold text-emerald-900">
              Order Created: {confirmedOrder.orderNumber}
            </h2>
            <p className="mt-2 text-sm text-emerald-800">
              Order Status: <strong>{confirmedOrder.status}</strong> · Payment
              Status: <strong>{confirmedOrder.paymentStatus}</strong> · Total: ₹
              {confirmedOrder.grandTotal}
            </p>
            <div className="mt-4 flex gap-3">
              {confirmedOrder.paymentStatus !== "CAPTURED" &&
                paymentMethod === "RAZORPAY" && (
                  <button
                    type="button"
                    onClick={() => launchRazorpayCheckout(confirmedOrder)}
                    className="rounded-md bg-blue-600 px-4 py-2 text-xs font-medium text-white hover:bg-blue-700"
                  >
                    {confirmedOrder.paymentStatus === "FAILED"
                      ? "Retry Payment"
                      : "Complete Payment"}
                  </button>
                )}
              <Link
                href="/dashboard"
                className="inline-block rounded-md bg-slate-900 px-4 py-2 text-xs font-medium text-white"
              >
                View Orders
              </Link>
            </div>
          </div>
        ) : (
          <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_360px]">
            <form
              onSubmit={handlePreview}
              className="space-y-4 rounded-xl border border-slate-200 p-6 text-sm"
            >
              <h2 className="text-base font-semibold text-slate-900">
                Delivery Address (India)
              </h2>

              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  type="text"
                  required
                  placeholder="Full Name"
                  value={address.fullName}
                  onChange={(e) => updateField("fullName", e.target.value)}
                  className="rounded border border-slate-300 px-3 py-2"
                />
                <input
                  type="tel"
                  required
                  placeholder="10-digit Mobile (e.g. 9876543210)"
                  value={address.mobile}
                  onChange={(e) => updateField("mobile", e.target.value)}
                  className="rounded border border-slate-300 px-3 py-2"
                />
                <input
                  type="email"
                  required
                  placeholder="Email"
                  value={address.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  className="rounded border border-slate-300 px-3 py-2"
                />
                <input
                  type="text"
                  required
                  placeholder="House / Flat Number"
                  value={address.houseNumber}
                  onChange={(e) => updateField("houseNumber", e.target.value)}
                  className="rounded border border-slate-300 px-3 py-2"
                />
                <input
                  type="text"
                  required
                  placeholder="Street"
                  value={address.street}
                  onChange={(e) => updateField("street", e.target.value)}
                  className="rounded border border-slate-300 px-3 py-2"
                />
                <input
                  type="text"
                  required
                  placeholder="Area / Locality"
                  value={address.area}
                  onChange={(e) => updateField("area", e.target.value)}
                  className="rounded border border-slate-300 px-3 py-2"
                />
                <input
                  type="text"
                  placeholder="Landmark (Optional)"
                  value={address.landmark ?? ""}
                  onChange={(e) => updateField("landmark", e.target.value)}
                  className="rounded border border-slate-300 px-3 py-2"
                />
                <input
                  type="text"
                  required
                  placeholder="City"
                  value={address.city}
                  onChange={(e) => updateField("city", e.target.value)}
                  className="rounded border border-slate-300 px-3 py-2"
                />
                <input
                  type="text"
                  required
                  placeholder="State"
                  value={address.state}
                  onChange={(e) => updateField("state", e.target.value)}
                  className="rounded border border-slate-300 px-3 py-2"
                />
                <input
                  type="text"
                  required
                  placeholder="6-digit PIN Code"
                  value={address.pinCode}
                  onChange={(e) => updateField("pinCode", e.target.value)}
                  className="rounded border border-slate-300 px-3 py-2 font-mono"
                />
              </div>

              <div className="grid gap-3 pt-2 sm:grid-cols-2">
                <input
                  type="text"
                  placeholder="Coupon Code (Optional)"
                  value={couponCode}
                  onChange={(e) => setCouponCode(e.target.value)}
                  className="rounded border border-slate-300 px-3 py-2"
                />
                <select
                  value={paymentMethod}
                  onChange={(e) =>
                    setPaymentMethod(
                      e.target.value as
                        | "RAZORPAY"
                        | "STRIPE"
                        | "COD"
                        | "BANK_TRANSFER"
                    )
                  }
                  className="rounded border border-slate-300 px-3 py-2"
                >
                  <option value="RAZORPAY">Razorpay (UPI / Card / NetBanking)</option>
                  <option value="STRIPE">Stripe</option>
                  <option value="COD">Cash on Delivery</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="rounded-lg bg-slate-900 px-5 py-2.5 font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {submitting ? "Calculating..." : "Validate PIN & Review Order"}
              </button>
            </form>

            <div className="h-fit space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-6 text-sm">
              <h2 className="text-base font-semibold text-slate-900">
                Checkout Summary
              </h2>
              {!preview ? (
                <p className="text-xs text-slate-500">
                  Enter your delivery address and PIN code to calculate shipping
                  and taxes.
                </p>
              ) : (
                <>
                  <p className="text-xs text-emerald-700">
                    Serviceable PIN {preview.shipping.pinCode} · Est. delivery:{" "}
                    {preview.shipping.estimatedDays} days
                  </p>
                  <dl className="space-y-2 border-t border-slate-200 pt-3">
                    <div className="flex justify-between">
                      <dt className="text-slate-600">Subtotal</dt>
                      <dd className="font-mono">₹{preview.pricing.subtotal}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-600">Discount</dt>
                      <dd className="font-mono text-emerald-700">
                        -₹{preview.pricing.discountTotal}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-600">GST Tax</dt>
                      <dd className="font-mono">₹{preview.pricing.taxTotal}</dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-slate-600">Shipping</dt>
                      <dd className="font-mono">
                        ₹{preview.pricing.shippingTotal}
                      </dd>
                    </div>
                    <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold">
                      <dt>Final Amount</dt>
                      <dd className="font-mono">
                        ₹{preview.pricing.grandTotal}
                      </dd>
                    </div>
                  </dl>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={handleConfirmOrder}
                    className="w-full rounded-lg bg-blue-600 px-4 py-2.5 font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    Confirm Order
                  </button>
                </>
              )}
            </div>
          </div>
        )}
      </Container>
      <SiteFooter />
    </div>
  );
}
