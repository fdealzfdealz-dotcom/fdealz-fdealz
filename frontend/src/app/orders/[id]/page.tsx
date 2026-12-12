"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { Container } from "@/components";
import { SiteFooter } from "@/components/navigation/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { DeliveredActions } from "@/components/orders/DeliveredActions";
import { OrderReceipt } from "@/components/orders/OrderReceipt";
import { OrderStatusBadge } from "@/components/orders/OrderStatusBadge";
import { OrderTimeline } from "@/components/orders/OrderTimeline";
import { PayNow } from "@/components/orders/PayNow";
import { EmptyState } from "@/components/ui/EmptyState";
import { PanelSkeleton } from "@/components/ui/Skeletons";
import { useAuth } from "@/hooks";
import { ApiClientError, customerService } from "@/services";
import type { OrderDetail } from "@/types/order";
import { formatDate } from "@/utils/format";
import { needsPayment } from "@/utils/order";

export default function OrderDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { user, isLoading } = useAuth();
  const [order, setOrder] = useState<OrderDetail | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const { data } = await customerService.getOrder(id);
      setOrder(data ?? null);
    } catch (err) {
      setError(
        err instanceof ApiClientError && err.status < 500
          ? "We could not find this order in your account."
          : "The order could not be loaded. Please try again."
      );
    }
  }, [id]);

  useEffect(() => {
    if (isLoading) return;
    if (!user) {
      router.replace(`/login?redirect=${encodeURIComponent(`/orders/${id}`)}`);
      return;
    }
    void load();
  }, [isLoading, user, router, id, load]);

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <main>
        <Container className="max-w-7xl py-8">
          {error ? (
            <EmptyState
              title="Order not available"
              description={error}
              actionLabel="My Orders"
              actionHref="/dashboard?tab=orders"
            />
          ) : !order ? (
            <PanelSkeleton className="h-96" />
          ) : (
            <div className="space-y-6">
              <div>
                <Link
                  href="/dashboard?tab=orders"
                  className="text-xs font-semibold text-teal-700 hover:text-teal-900"
                >
                  ← My Orders
                </Link>
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  <h1 className="break-all text-2xl font-extrabold tracking-tight text-slate-900">
                    Order {order.orderNumber}
                  </h1>
                  <OrderStatusBadge order={order} />
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  Placed on {formatDate(order.placedAt)}
                </p>
              </div>

              {needsPayment(order) && (
                <PayNow
                  order={order}
                  onUpdate={(next) => {
                    setOrder(next);
                    void load();
                  }}
                />
              )}

              {order.status === "CANCELLED" ? (
                <p className="alert-error">
                  This order was cancelled and will not be delivered.
                </p>
              ) : (
                order.status !== "REFUNDED" && (
                  <section className="card p-5 sm:p-6">
                    <h2 className="sr-only">Order progress</h2>
                    <OrderTimeline order={order} />
                  </section>
                )
              )}

              {order.shipments?.map((shipment) => {
                const tracking = shipment.trackingNumber ?? shipment.awbCode;
                return (
                  <section
                    key={shipment.id}
                    className="card flex flex-wrap items-center justify-between gap-4 p-5 text-sm"
                  >
                    <div className="min-w-0">
                      <h2 className="text-base font-bold text-slate-900">
                        Courier: {shipment.carrier}
                      </h2>
                      <p className="mt-1 break-all text-slate-600">
                        {tracking
                          ? `Tracking number ${tracking}`
                          : "The tracking number will appear here once the courier picks up your order."}
                      </p>
                    </div>
                    {shipment.trackingUrl?.startsWith("http") && (
                      <a
                        href={shipment.trackingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="btn-primary"
                      >
                        Track Shipment
                      </a>
                    )}
                  </section>
                );
              })}

              <OrderReceipt order={order} />

              {order.status === "DELIVERED" && (
                <DeliveredActions order={order} onReturned={() => void load()} />
              )}

              <p className="text-center text-sm text-slate-600">
                Need help with this order?{" "}
                <Link
                  href="/pages/contact"
                  className="font-semibold text-teal-700 hover:text-teal-900"
                >
                  Contact us
                </Link>{" "}
                and mention {order.orderNumber}.
              </p>
            </div>
          )}
        </Container>
      </main>
      <SiteFooter />
    </div>
  );
}
