"use client";

import Link from "next/link";
import {
  useEffect,
  useState,
  type FormEvent,
  type HTMLInputTypeAttribute,
} from "react";
import { Container } from "@/components";
import { Logo } from "@/components/brand/Logo";
import { SiteFooter } from "@/components/navigation/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { trackAnalyticsEvent } from "@/components/analytics/GoogleAnalytics";
import { PageHero } from "@/components/ui/PageHero";
import { PriceBreakdown } from "@/components/ui/PriceBreakdown";
import { useAuth } from "@/hooks";
import { ApiClientError, checkoutService, paymentService } from "@/services";
import type {
  CheckoutPreviewResponse,
  IndianAddressForm,
} from "@/services/checkoutService";
import { useStorefront } from "@/store";
import { env, formatINR } from "@/utils";

type PaymentMethod = "RAZORPAY" | "COD";

const PAYMENT_OPTIONS: Array<{
  value: PaymentMethod;
  label: string;
  hint: string;
}> = [
  {
    value: "RAZORPAY",
    label: "Pay Online",
    hint: "UPI, cards or netbanking via Razorpay",
  },
  {
    value: "COD",
    label: "Cash on Delivery",
    hint: "Available for orders up to ₹50,000",
  },
];

const ADDRESS_FIELDS: Array<{
  key: keyof IndianAddressForm;
  label: string;
  type?: HTMLInputTypeAttribute;
  inputMode?: "numeric" | "tel";
  autoComplete?: string;
  placeholder?: string;
  optional?: boolean;
}> = [
  { key: "fullName", label: "Full name", autoComplete: "name" },
  {
    key: "mobile",
    label: "Mobile number",
    type: "tel",
    autoComplete: "tel-national",
    placeholder: "10-digit number",
  },
  { key: "email", label: "Email", type: "email", autoComplete: "email" },
  { key: "houseNumber", label: "House / flat number" },
  { key: "street", label: "Street" },
  { key: "area", label: "Area / locality" },
  { key: "landmark", label: "Landmark", optional: true },
  { key: "city", label: "City", autoComplete: "address-level2" },
  { key: "state", label: "State", autoComplete: "address-level1" },
  {
    key: "pinCode",
    label: "PIN code",
    inputMode: "numeric",
    autoComplete: "postal-code",
    placeholder: "6 digits",
  },
];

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
  const { isAuthenticated } = useAuth();
  const { setCartItems } = useStorefront();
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
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("RAZORPAY");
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

  // Carry over a coupon applied on the cart page
  useEffect(() => {
    const code = new URLSearchParams(window.location.search).get("coupon");
    if (code) setCouponCode(code);
  }, []);

  function updateField(key: keyof IndianAddressForm, value: string) {
    setAddress((prev) => ({ ...prev, [key]: value }));
    // Shipping depends on the address, so the reviewed total is no longer valid
    setPreview(null);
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
      setError(
        "Unable to load Razorpay Checkout SDK. You can retry payment below."
      );
      return;
    }

    const rzpRes = await paymentService.createRazorpayOrder(order.id);
    const session = rzpRes.data;
    if (!session) return;

    const rzp = new window.Razorpay({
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
      if (order) {
        // The server has emptied the cart; clear the local copy too, otherwise
        // the next cart visit would push these items back in.
        setCartItems([]);
      }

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
        err instanceof ApiClientError
          ? err.message
          : "Order confirmation failed"
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <main>
        <PageHero
          title={confirmedOrder ? "Order Placed" : "Checkout"}
          description={
            confirmedOrder
              ? undefined
              : "Enter your delivery details, review the total, then confirm."
          }
          crumbs={[{ label: "Cart", href: "/cart" }, { label: "Checkout" }]}
        />
        <Container className="max-w-7xl py-8">
          {error && (
            <div role="alert" className="alert-error mb-5">
              {error}
            </div>
          )}

          {confirmedOrder ? (
            <div className="card mx-auto max-w-2xl p-8 text-center">
              <Logo className="mx-auto h-9" />
              <h2 className="mt-6 text-xl font-extrabold text-slate-900">
                Thank you for your order
              </h2>
              <p className="mt-1 break-words text-sm text-slate-600">
                Order number{" "}
                <strong className="text-slate-900">
                  {confirmedOrder.orderNumber}
                </strong>
              </p>
              <dl className="mt-6 grid gap-3 text-sm sm:grid-cols-3">
                {[
                  ["Order status", confirmedOrder.status],
                  ["Payment", confirmedOrder.paymentStatus],
                  ["Total", formatINR(confirmedOrder.grandTotal)],
                ].map(([label, value]) => (
                  <div key={label} className="rounded-xl bg-slate-50 p-4">
                    <dt className="text-xs text-slate-500">{label}</dt>
                    <dd className="mt-0.5 font-bold text-slate-900">{value}</dd>
                  </div>
                ))}
              </dl>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                {confirmedOrder.paymentStatus !== "CAPTURED" &&
                  paymentMethod === "RAZORPAY" && (
                    <button
                      type="button"
                      onClick={() => launchRazorpayCheckout(confirmedOrder)}
                      className="btn-primary"
                    >
                      {confirmedOrder.paymentStatus === "FAILED"
                        ? "Retry Payment"
                        : "Complete Payment"}
                    </button>
                  )}
                <Link
                  href={isAuthenticated ? "/dashboard" : "/products"}
                  className="btn-secondary"
                >
                  {isAuthenticated ? "View Orders" : "Continue Shopping"}
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid gap-6 lg:grid-cols-[1fr_360px] lg:items-start">
              <form onSubmit={handlePreview} className="card p-5 sm:p-7">
                <h2 className="text-base font-bold text-slate-900">
                  Delivery Address
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  {ADDRESS_FIELDS.map((field) => (
                    <div key={field.key}>
                      <label
                        htmlFor={`checkout-${field.key}`}
                        className="field-label"
                      >
                        {field.label}
                        {field.optional && (
                          <span className="font-normal text-slate-500">
                            {" "}
                            (optional)
                          </span>
                        )}
                      </label>
                      <input
                        id={`checkout-${field.key}`}
                        type={field.type ?? "text"}
                        inputMode={field.inputMode}
                        autoComplete={field.autoComplete}
                        placeholder={field.placeholder}
                        required={!field.optional}
                        value={address[field.key] ?? ""}
                        onChange={(e) => updateField(field.key, e.target.value)}
                        className="field"
                      />
                    </div>
                  ))}
                </div>

                <fieldset className="mt-7">
                  <legend className="text-base font-bold text-slate-900">
                    Payment Method
                  </legend>
                  <div className="mt-3 grid gap-3 sm:grid-cols-2">
                    {PAYMENT_OPTIONS.map((option) => (
                      <label
                        key={option.value}
                        className={`flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition ${
                          paymentMethod === option.value
                            ? "border-teal-700 bg-teal-50/60 ring-2 ring-teal-100"
                            : "border-slate-300 hover:border-teal-500"
                        }`}
                      >
                        <input
                          type="radio"
                          name="paymentMethod"
                          value={option.value}
                          checked={paymentMethod === option.value}
                          onChange={() => setPaymentMethod(option.value)}
                          className="mt-0.5 h-4 w-4 accent-teal-700"
                        />
                        <span>
                          <span className="block text-sm font-semibold text-slate-900">
                            {option.label}
                          </span>
                          <span className="block text-xs text-slate-600">
                            {option.hint}
                          </span>
                        </span>
                      </label>
                    ))}
                  </div>
                </fieldset>

                <div className="mt-7 flex flex-wrap items-end gap-4 border-t border-slate-100 pt-6">
                  <div className="min-w-[200px] flex-1">
                    <label htmlFor="checkout-coupon" className="field-label">
                      Coupon code{" "}
                      <span className="font-normal text-slate-500">
                        (optional)
                      </span>
                    </label>
                    <input
                      id="checkout-coupon"
                      type="text"
                      value={couponCode}
                      onChange={(e) => {
                        setCouponCode(e.target.value);
                        setPreview(null);
                      }}
                      className="field"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={submitting}
                    className={preview ? "btn-secondary" : "btn-primary"}
                  >
                    {submitting ? "Please wait..." : "Review Order"}
                  </button>
                </div>
              </form>

              <div className="card space-y-4 p-5 text-sm lg:sticky lg:top-24">
                <h2 className="text-base font-bold text-slate-900">
                  Order Summary
                </h2>
                {!preview ? (
                  <p className="text-sm leading-relaxed text-slate-600">
                    Fill in your address and choose Review Order to see delivery
                    time, shipping and GST.
                  </p>
                ) : (
                  <>
                    <p className="alert-success">
                      Delivers to {preview.shipping.pinCode} in about{" "}
                      {preview.shipping.estimatedDays} days
                    </p>
                    <PriceBreakdown
                      subtotal={preview.pricing.subtotal}
                      discount={preview.pricing.discountTotal}
                      tax={preview.pricing.taxTotal}
                      shipping={preview.pricing.shippingTotal}
                      total={preview.pricing.grandTotal}
                    />
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={handleConfirmOrder}
                      className="btn-primary w-full"
                    >
                      {paymentMethod === "RAZORPAY"
                        ? "Confirm & Pay"
                        : "Confirm Order"}
                    </button>
                  </>
                )}
              </div>
            </div>
          )}
        </Container>
      </main>
      <SiteFooter />
    </div>
  );
}
