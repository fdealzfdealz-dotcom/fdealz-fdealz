"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { Container } from "@/components";
import { CouponBox } from "@/components/cart/CouponBox";
import {
  AddressFields,
  CONTACT_KEYS,
  PLACE_KEYS,
  type AddressKey,
} from "@/components/checkout/AddressFields";
import { CheckoutSteps } from "@/components/checkout/CheckoutSteps";
import { SiteFooter } from "@/components/navigation/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { ItemImage } from "@/components/orders/OrderReceipt";
import { EmptyState } from "@/components/ui/EmptyState";
import { PriceBreakdown } from "@/components/ui/PriceBreakdown";
import { PanelSkeleton } from "@/components/ui/Skeletons";
import { useAuth } from "@/hooks";
import {
  ApiClientError,
  cartService,
  checkoutService,
  customerService,
} from "@/services";
import type { BackendCartResponse } from "@/services/cartService";
import type {
  IndianAddressForm,
  PinServiceability,
} from "@/services/checkoutService";
import type { CustomerAddress } from "@/services/customerService";
import { useStorefront } from "@/store";
import { formatINR } from "@/utils";
import {
  EMPTY_ADDRESS,
  addressLine,
  fromSavedAddress,
  isCompleteAddress,
  isPinCode,
  toIndianMobile,
  toSavedAddress,
} from "@/utils/address";
import { readLastOrder, saveLastOrder } from "@/utils/order";
import { payForOrder, trackPurchase } from "@/utils/razorpay";

type PaymentMethod = "RAZORPAY" | "COD";
type ConfirmPayload = Parameters<typeof checkoutService.confirm>[0];

const NEW_ADDRESS = "new";
const FORM_ID = "checkout-form";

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
    hint: "Pay when your order arrives",
  },
];

function newIdempotencyKey(): string {
  return typeof crypto !== "undefined" && crypto.randomUUID
    ? crypto.randomUUID()
    : `idem-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function errorText(err: unknown, fallback: string): string {
  return err instanceof ApiClientError ? err.message : fallback;
}

export default function CheckoutPage() {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAuth();
  const { setCartItems } = useStorefront();

  const [cart, setCart] = useState<BackendCartResponse | null>(null);
  const [cartError, setCartError] = useState<string | null>(null);
  const [hasLastOrder, setHasLastOrder] = useState(false);

  const [savedAddresses, setSavedAddresses] = useState<CustomerAddress[]>([]);
  const [selectedId, setSelectedId] = useState<string>(NEW_ADDRESS);
  const [form, setForm] = useState<IndianAddressForm>(EMPTY_ADDRESS);
  const [editContact, setEditContact] = useState(false);
  const [saveAddress, setSaveAddress] = useState(true);

  const [delivery, setDelivery] = useState<PinServiceability | null>(null);
  const [pinError, setPinError] = useState<string | null>(null);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("RAZORPAY");
  const [couponBusy, setCouponBusy] = useState(false);
  const [couponError, setCouponError] = useState<string | null>(null);
  const [placing, setPlacing] = useState<"order" | "payment" | null>(null);
  const [error, setError] = useState<string | null>(null);

  /** An order request whose answer was lost; sending it again cannot duplicate it. */
  const unanswered = useRef<ConfirmPayload | null>(null);

  // ---- Cart and coupon -----------------------------------------------------

  // Signed-out (e.g. the session ran out): sign in first, then come back here
  useEffect(() => {
    if (authLoading || user) return;
    const back = `${window.location.pathname}${window.location.search}`;
    router.replace(`/login?redirect=${encodeURIComponent(back)}`);
  }, [authLoading, user, router]);

  useEffect(() => {
    if (authLoading || !user) return;
    const code = new URLSearchParams(window.location.search).get("coupon");
    setHasLastOrder(readLastOrder() !== null);
    cartService
      .getCart(code ?? undefined)
      .catch((err) => {
        if (!code) throw err;
        setCouponError(errorText(err, "The coupon could not be applied."));
        return cartService.getCart();
      })
      .then((res) => setCart(res.data ?? null))
      .catch((err) =>
        setCartError(errorText(err, "Your cart could not be loaded."))
      );
  }, [authLoading, user]);

  async function changeCoupon(code: string | null): Promise<boolean> {
    setCouponError(null);
    setCouponBusy(true);
    try {
      const res = await cartService.getCart(code ?? undefined);
      if (res.data) setCart(res.data);
      unanswered.current = null;
      return true;
    } catch (err) {
      setCouponError(errorText(err, "The coupon could not be applied."));
      return false;
    } finally {
      setCouponBusy(false);
    }
  }

  // ---- Address -------------------------------------------------------------

  // Contact details come from the account, so only missing ones are asked for
  const accountContact = useMemo(() => {
    const name = [user?.firstName, user?.lastName]
      .filter(Boolean)
      .join(" ")
      .trim();
    return {
      fullName: name.length >= 2 ? name : "",
      mobile: toIndianMobile(user?.phone),
      email: user?.email ?? "",
    };
  }, [user]);

  useEffect(() => {
    if (!user) return;
    setForm((prev) => ({
      ...prev,
      fullName: prev.fullName || accountContact.fullName,
      mobile: prev.mobile || accountContact.mobile,
      email: prev.email || accountContact.email,
    }));
    customerService
      .listAddresses()
      .then(({ data }) => {
        const usable = (data ?? []).filter((saved) =>
          isCompleteAddress(fromSavedAddress(saved, user.email))
        );
        setSavedAddresses(usable);
        // The default address comes first
        if (usable[0]) setSelectedId(usable[0].id);
      })
      // Without the list, the form below still works
      .catch(() => {});
  }, [user, accountContact]);

  const selected = savedAddresses.find((a) => a.id === selectedId);
  const address =
    selected && user ? fromSavedAddress(selected, user.email) : form;
  const contactKeys = CONTACT_KEYS.filter(
    (key) => editContact || !accountContact[key]
  );
  const knownContact = Object.values(accountContact).filter(Boolean);

  function updateField(key: AddressKey, value: string) {
    setForm((prev) => ({ ...prev, [key]: value }));
    unanswered.current = null;
  }

  // ---- Delivery and totals -------------------------------------------------

  const { pinCode } = address;
  const totals = cart?.totals;
  const discountedSubtotal = totals
    ? Math.max(0, Number(totals.subtotal) - Number(totals.discountTotal))
    : null;

  useEffect(() => {
    setDelivery(null);
    setPinError(null);
    if (!isPinCode(pinCode) || discountedSubtotal === null) return;
    let current = true;
    checkoutService
      .checkPin(pinCode, discountedSubtotal)
      .then((res) => current && setDelivery(res.data ?? null))
      .catch((err) => {
        // A failed check is not a refusal: placing the order checks again
        if (current && err instanceof ApiClientError && err.status === 400) {
          setPinError(err.message);
        }
      });
    return () => {
      current = false;
    };
  }, [pinCode, discountedSubtotal]);

  const codAvailable = delivery?.codAvailable ?? true;
  useEffect(() => {
    if (!codAvailable) setPaymentMethod("RAZORPAY");
  }, [codAvailable]);

  // A zero estimate means free shipping, from a coupon or the order value
  const shipping = !totals
    ? 0
    : Number(totals.shippingEstimate) === 0
      ? 0
      : (delivery?.shippingFee ?? Number(totals.shippingEstimate));
  const total = totals
    ? Number(totals.grandTotal) - Number(totals.shippingEstimate) + shipping
    : 0;

  // ---- Placing the order ---------------------------------------------------

  async function handlePlaceOrder(e: FormEvent) {
    e.preventDefault();
    if (placing || !totals) return;
    setError(null);
    if (pinError) {
      setError(pinError);
      return;
    }
    setPlacing("order");

    let payload = unanswered.current;
    try {
      if (!payload) {
        // Prices and stock may have changed since the page was opened
        const couponCode = totals.couponCode ?? undefined;
        const { data: preview } = await checkoutService.preview(
          address,
          couponCode
        );
        if (
          preview &&
          Math.abs(Number(preview.pricing.grandTotal) - total) >= 0.01
        ) {
          const fresh = await cartService.getCart(couponCode);
          if (fresh.data) setCart(fresh.data);
          setDelivery(preview.shipping);
          setError(
            `The total is now ${formatINR(preview.pricing.grandTotal)}. Please check it and place the order again.`
          );
          setPlacing(null);
          return;
        }
        payload = {
          address,
          paymentMethod,
          couponCode,
          idempotencyKey: newIdempotencyKey(),
        };
      }

      unanswered.current = payload;
      const { data: order } = await checkoutService.confirm(payload);
      unanswered.current = null;
      if (!order) throw new Error("Empty response");

      saveLastOrder(order);
      // The server has emptied the cart; clear the local copy too, otherwise
      // the next cart visit would push these items back in.
      setCartItems([]);
      if (user && !selected && saveAddress) {
        try {
          await customerService.createAddress(
            toSavedAddress(payload.address, savedAddresses.length === 0)
          );
        } catch {
          // The order is placed; not having saved the address must not disturb it
        }
      }

      if (payload.paymentMethod === "RAZORPAY") {
        setPlacing("payment");
        const result = await payForOrder(order);
        saveLastOrder(result.order, result.error);
      } else {
        trackPurchase(order);
      }
      router.push("/checkout/success");
    } catch (err) {
      // Refused by the server: nothing was placed, so the next try is a new one
      if (err instanceof ApiClientError && err.status < 500) {
        unanswered.current = null;
      }
      setError(
        errorText(
          err,
          "We could not reach the store. Check your connection and try again; your order will not be placed twice."
        )
      );
      setPlacing(null);
    }
  }

  // ---- Page ----------------------------------------------------------------

  const items = cart?.cart.items ?? [];
  const loginHref = `/login?redirect=${encodeURIComponent(
    totals?.couponCode
      ? `/checkout?coupon=${encodeURIComponent(totals.couponCode)}`
      : "/checkout"
  )}`;

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <main>
        <Container className="max-w-7xl py-8">
          <h1 className="sr-only">Checkout</h1>
          <CheckoutSteps current={2} />

          {cartError ? (
            <EmptyState
              title="Checkout is not available"
              description={cartError}
              actionLabel="Back to Cart"
              actionHref="/cart"
            />
          ) : !cart || !totals ? (
            <PanelSkeleton className="h-96" />
          ) : items.length === 0 ? (
            hasLastOrder ? (
              <EmptyState
                title="Your cart is empty"
                description="Looking for the order you just placed?"
                actionLabel="View Last Order"
                actionHref="/checkout/success"
              />
            ) : (
              <EmptyState
                title="Your cart is empty"
                description="Add a product to your cart to check out."
                actionLabel="Continue Shopping"
                actionHref="/products"
              />
            )
          ) : (
            <div className="grid gap-6 lg:grid-cols-[1fr_380px] lg:items-start">
              <form
                id={FORM_ID}
                onSubmit={handlePlaceOrder}
                className="min-w-0 space-y-6"
              >
                {!user && (
                  <p className="card flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-sm text-slate-700 sm:px-6">
                    <span>
                      Have an account? Sign in to use your saved address and
                      track this order.
                    </span>
                    <Link
                      href={loginHref}
                      className="font-semibold text-teal-700 hover:text-teal-900"
                    >
                      Sign In
                    </Link>
                  </p>
                )}

                <section className="card p-5 sm:p-6">
                  <h2 className="text-lg font-bold text-slate-900">
                    Delivery Address
                  </h2>

                  {savedAddresses.length > 0 && user && (
                    <fieldset className="mt-4">
                      <legend className="sr-only">
                        Choose a delivery address
                      </legend>
                      <div className="grid gap-3 sm:grid-cols-2">
                        {savedAddresses.map((saved) => (
                          <ChoiceCard
                            key={saved.id}
                            name="savedAddress"
                            checked={selectedId === saved.id}
                            onSelect={() => {
                              setSelectedId(saved.id);
                              unanswered.current = null;
                            }}
                            title={saved.fullName}
                            hint={`${addressLine(
                              fromSavedAddress(saved, user.email)
                            )} · ${saved.phone}`}
                          />
                        ))}
                        <ChoiceCard
                          name="savedAddress"
                          checked={!selected}
                          onSelect={() => {
                            setSelectedId(NEW_ADDRESS);
                            unanswered.current = null;
                          }}
                          title="+ New address"
                          hint="Deliver somewhere else"
                        />
                      </div>
                      {selected && (pinError || delivery) && (
                        <p
                          role="status"
                          className={`mt-3 text-sm font-medium ${
                            pinError ? "text-red-600" : "text-emerald-700"
                          }`}
                        >
                          {pinError ??
                            `Delivery in about ${delivery?.estimatedDays} days`}
                        </p>
                      )}
                    </fieldset>
                  )}

                  {!selected && (
                    <div className="mt-4 space-y-5">
                      {user && !editContact && knownContact.length > 0 && (
                        <p className="flex flex-wrap items-center gap-x-2 text-sm text-slate-600">
                          <span className="break-all">
                            Delivering to {knownContact.join(" · ")}
                          </span>
                          <button
                            type="button"
                            onClick={() => setEditContact(true)}
                            className="font-semibold text-teal-700 hover:underline"
                          >
                            Change
                          </button>
                        </p>
                      )}
                      <AddressFields
                        idPrefix="checkout"
                        keys={PLACE_KEYS}
                        value={form}
                        onChange={updateField}
                        pinMessage={
                          pinError
                            ? { text: pinError, ok: false }
                            : delivery
                              ? {
                                  text: `Delivery in about ${delivery.estimatedDays} days`,
                                  ok: true,
                                }
                              : null
                        }
                      />
                      {user && (
                        <label className="flex items-center gap-2 text-sm text-slate-700">
                          <input
                            type="checkbox"
                            checked={saveAddress}
                            onChange={(e) => setSaveAddress(e.target.checked)}
                            className="h-4 w-4 accent-teal-700"
                          />
                          Save this address for next time
                        </label>
                      )}
                    </div>
                  )}
                </section>

                {!selected && !authLoading && contactKeys.length > 0 && (
                  <section className="card p-5 sm:p-6">
                    <h2 className="text-lg font-bold text-slate-900">
                      Contact Details
                    </h2>
                    <p className="mb-4 mt-1 text-sm text-slate-600">
                      For the courier and your order updates.
                    </p>
                    <AddressFields
                      idPrefix="checkout"
                      keys={contactKeys}
                      value={form}
                      onChange={updateField}
                    />
                  </section>
                )}

                <fieldset className="card p-5 sm:p-6">
                  <legend className="sr-only">Payment method</legend>
                  <h2 aria-hidden="true" className="text-lg font-bold text-slate-900">
                    Payment Method
                  </h2>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {PAYMENT_OPTIONS.map((option) => {
                      const unavailable =
                        option.value === "COD" && !codAvailable;
                      return (
                        <ChoiceCard
                          key={option.value}
                          name="paymentMethod"
                          value={option.value}
                          checked={paymentMethod === option.value}
                          disabled={unavailable}
                          onSelect={() => {
                            setPaymentMethod(option.value);
                            unanswered.current = null;
                          }}
                          title={option.label}
                          hint={
                            unavailable
                              ? "Not available for orders above ₹50,000"
                              : option.hint
                          }
                        />
                      );
                    })}
                  </div>
                </fieldset>
              </form>

              <aside className="card space-y-4 p-5 text-sm lg:sticky lg:top-32">
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-lg font-bold text-slate-900">
                    Order Summary
                  </h2>
                  <Link
                    href="/cart"
                    className="text-xs font-semibold text-teal-700 hover:text-teal-900"
                  >
                    Edit Cart
                  </Link>
                </div>
                <ul className="max-h-60 space-y-3 overflow-y-auto">
                  {items.map((item) => (
                    <li key={item.id} className="flex items-center gap-3">
                      <ItemImage
                        url={item.variant.product.images[0]?.url}
                        className="h-12 w-12"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-2 text-xs font-semibold text-slate-900">
                          {item.variant.product.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          Qty {item.quantity}
                        </p>
                      </div>
                      <p className="flex-shrink-0 text-xs font-semibold tabular-nums text-slate-900">
                        {formatINR(Number(item.variant.price) * item.quantity)}
                      </p>
                    </li>
                  ))}
                </ul>

                <div className="border-t border-slate-200 pt-4">
                  <CouponBox
                    subtotal={Number(totals.subtotal)}
                    appliedCode={totals.couponCode}
                    disabled={couponBusy || placing !== null}
                    onChange={changeCoupon}
                  />
                  {couponError && (
                    <p role="alert" className="mt-2 text-xs font-medium text-red-600">
                      {couponError}
                    </p>
                  )}
                </div>

                <PriceBreakdown
                  subtotal={totals.subtotal}
                  discount={totals.discountTotal}
                  tax={totals.taxTotal}
                  shipping={shipping.toFixed(2)}
                  shippingLabel={
                    delivery || shipping === 0
                      ? "Shipping"
                      : "Estimated shipping"
                  }
                  total={total.toFixed(2)}
                />

                {error && (
                  <p role="alert" className="alert-error">
                    {error}
                  </p>
                )}
                <button
                  type="submit"
                  form={FORM_ID}
                  disabled={placing !== null || couponBusy}
                  className="btn-primary w-full py-3 text-base"
                >
                  {placing === "payment"
                    ? "Waiting for payment..."
                    : placing === "order"
                      ? "Placing your order..."
                      : paymentMethod === "RAZORPAY"
                        ? `Pay ${formatINR(total)}`
                        : "Place Order"}
                </button>
                <p className="text-center text-xs text-slate-500">
                  {paymentMethod === "RAZORPAY"
                    ? "You will pay securely in the Razorpay window."
                    : `Keep ${formatINR(total)} ready when your order arrives.`}
                </p>
              </aside>
            </div>
          )}
        </Container>
      </main>
      <SiteFooter />
    </div>
  );
}

function ChoiceCard({
  name,
  value,
  checked,
  disabled = false,
  onSelect,
  title,
  hint,
}: {
  name: string;
  value?: string;
  checked: boolean;
  disabled?: boolean;
  onSelect: () => void;
  title: string;
  hint: string;
}) {
  return (
    <label
      className={`flex items-start gap-3 rounded-xl border p-4 transition ${
        disabled
          ? "cursor-not-allowed border-slate-200 bg-slate-50 opacity-70"
          : checked
            ? "cursor-pointer border-teal-700 bg-teal-50/60 ring-2 ring-teal-100"
            : "cursor-pointer border-slate-300 hover:border-teal-500"
      }`}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        onChange={onSelect}
        className="mt-0.5 h-4 w-4 flex-shrink-0 accent-teal-700"
      />
      <span className="min-w-0">
        <span className="block break-words text-sm font-semibold text-slate-900">
          {title}
        </span>
        <span className="mt-0.5 block break-words text-xs leading-relaxed text-slate-600">
          {hint}
        </span>
      </span>
    </label>
  );
}
