"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Container } from "@/components";
import { CheckoutSteps } from "@/components/checkout/CheckoutSteps";
import { SiteFooter } from "@/components/navigation/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { OrderReceipt } from "@/components/orders/OrderReceipt";
import { PayNow } from "@/components/orders/PayNow";
import { EmptyState } from "@/components/ui/EmptyState";
import { PanelSkeleton } from "@/components/ui/Skeletons";
import { useAuth } from "@/hooks";
import type { OrderDetail } from "@/types/order";
import {
  hasTemporaryNumber,
  needsPayment,
  readLastOrder,
  saveLastOrder,
} from "@/utils/order";

export default function OrderPlacedPage() {
  const { isAuthenticated } = useAuth();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const last = readLastOrder();
    setOrder(last?.order ?? null);
    setPaymentError(last?.paymentError ?? null);
    setLoaded(true);
  }, []);

  function handleUpdate(next: OrderDetail, nextError: string | null) {
    setOrder(next);
    saveLastOrder(next, nextError);
  }

  const unpaid = order ? needsPayment(order) : false;
  /** Online order not paid yet: it is not placed and has no order number */
  const notPlaced = order ? unpaid && hasTemporaryNumber(order) : false;
  const email = order?.shippingAddressSnapshot.email;

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <main>
        <Container className="max-w-7xl py-8">
          {!loaded ? (
            <PanelSkeleton />
          ) : !order ? (
            <EmptyState
              title="No recent order here"
              description="Signed-in customers can find all their orders under My Account."
              actionLabel="My Orders"
              actionHref="/dashboard?tab=orders"
            />
          ) : (
            <>
              <CheckoutSteps current={3} />
              <div className="space-y-6">
                <section className="card px-5 py-8 text-center sm:px-8">
                  <span
                    aria-hidden="true"
                    className={`mx-auto flex h-14 w-14 items-center justify-center rounded-full text-2xl font-bold text-white ${
                      unpaid ? "bg-amber-500" : "bg-emerald-600"
                    }`}
                  >
                    {unpaid ? "!" : "✓"}
                  </span>
                  <h1 className="mt-4 text-2xl font-extrabold tracking-tight text-slate-900">
                    {notPlaced
                      ? "Payment not completed"
                      : unpaid
                        ? "Your order is saved"
                        : "Thank you, your order is placed"}
                  </h1>
                  {notPlaced ? (
                    <p className="mt-2 text-sm text-slate-600">
                      Your order is not placed yet. Complete the payment below to
                      place it; you get your order number once it is paid.
                    </p>
                  ) : (
                    <p className="mt-2 text-sm text-slate-600">
                      Order number{" "}
                      <strong className="font-mono text-base text-slate-900">
                        {order.orderNumber}
                      </strong>
                    </p>
                  )}
                  {!unpaid && email && (
                    <p className="mt-1 break-words text-sm text-slate-600">
                      We will send order updates to {email}
                    </p>
                  )}
                  <div className="mt-6 flex flex-wrap justify-center gap-3">
                    <Link href="/products" className="btn-primary">
                      Continue Shopping
                    </Link>
                  </div>
                  {!isAuthenticated && !notPlaced && (
                    <p className="mt-4 text-xs text-slate-500">
                      Please note your order number. You will need it to ask us
                      about this order.
                    </p>
                  )}
                </section>
                {unpaid && (
                  <PayNow
                    order={order}
                    initialError={paymentError}
                    onUpdate={handleUpdate}
                  />
                )}
                <OrderReceipt order={order} />
              </div>
            </>
          )}
        </Container>
      </main>
      <SiteFooter />
    </div>
  );
}
