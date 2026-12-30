"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  AdminNotice,
  AdminTable,
  StatusPill,
  statusLabel,
} from "@/components/admin/AdminList";
import { AdminShell } from "@/components/admin/AdminShell";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import {
  adminFormLabelClass,
  adminInputClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/formStyles";
import { useAdminList } from "@/components/admin/useAdminList";
import { apiRequest } from "@/services";
import type { ApiResponse } from "@/types";
import { formatINR } from "@/utils";
import { formatDate } from "@/utils/format";

interface AdminReturnRow {
  id: string;
  returnNumber: string;
  status: string;
  reason: string;
  customerNotes: string | null;
  images?: string[] | null;
  pickupCarrier?: string | null;
  pickupTrackingNumber?: string | null;
  inspectionPassed: boolean | null;
  inspectionNotes?: string | null;
  requestedAt: string;
  exchange?: {
    productId: string;
    productName: string;
    variantName?: string;
    sku?: string;
    notes?: string;
  } | null;
  order: {
    orderNumber: string;
    subtotal: string;
    discountTotal: string;
    grandTotal: string;
    payments: Array<{ provider: string }>;
  };
  user: { email: string };
  refunds: Array<{
    id: string;
    amount: string;
    status: string;
    providerRefundId?: string | null;
    reason?: string | null;
    createdAt: string;
  }>;
  items: Array<{
    id: string;
    quantity: number;
    orderItem: { productName: string; quantity: number; totalPrice: string };
  }>;
}

type Step = "reject" | "fail" | "refund";

function itemsValue(ret: AdminReturnRow): number {
  const value = ret.items.reduce(
    (sum, { quantity, orderItem }) =>
      sum + (Number(orderItem.totalPrice) / orderItem.quantity) * quantity,
    0
  );
  const discount =
    Number(ret.order.discountTotal) / (Number(ret.order.subtotal) || 1);
  return Math.min(value * (1 - discount), Number(ret.order.grandTotal));
}

const isCash = (ret: AdminReturnRow) =>
  ret.order.payments[0]?.provider === "COD";

const refundStarted = (ret: AdminReturnRow) =>
  ret.refunds.some((refund) => refund.status !== "FAILED");

function returnStatusLabel(ret: AdminReturnRow): string | undefined {
  if (ret.status === "APPROVED") return "Approved, waiting for item";
  if (ret.status === "ITEM_RECEIVED") {
    if (refundStarted(ret)) return "Refund sent";
    return ret.inspectionPassed ? "Received, refund due" : "Received, not accepted";
  }
  return undefined;
}

export default function AdminReturnsPage() {
  const [statusFilter, setStatusFilter] = useState("");
  const [windowDays, setWindowDays] = useState("7");
  const [dialog, setDialog] = useState<{ step: Step; ret: AdminReturnRow } | null>(
    null
  );
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState("");

  const [pickupTarget, setPickupTarget] = useState<AdminReturnRow | null>(null);
  const [pickupCarrier, setPickupCarrier] = useState("");
  const [pickupTracking, setPickupTracking] = useState("");

  const [exchangeTarget, setExchangeTarget] = useState<AdminReturnRow | null>(null);
  const [exchangeProductId, setExchangeProductId] = useState("");
  const [exchangeNotes, setExchangeNotes] = useState("");
  const [catalogProducts, setCatalogProducts] = useState<
    Array<{ id: string; name: string; sku: string }>
  >([]);

  const list = useAdminList<AdminReturnRow>("/admin/returns", {
    status: statusFilter,
  });

  useEffect(() => {
    apiRequest<{ data?: { returnWindowDays: number } }>("/admin/returns/settings")
      .then(({ data }) => {
        if (data) setWindowDays(String(data.returnWindowDays));
      })
      .catch(() => undefined);
    apiRequest<ApiResponse<{ items: Array<{ id: string; name: string; sku: string }> }>>(
      "/admin/products?limit=100"
    )
      .then((res) => setCatalogProducts(res.data?.items ?? []))
      .catch(() => {});
  }, []);

  function handleSaveWindow(e: FormEvent) {
    e.preventDefault();
    void list.act(
      () =>
        apiRequest("/admin/returns/settings", {
          method: "PUT",
          body: JSON.stringify({ returnWindowDays: Number(windowDays) }),
        }),
      `Customers can now return items within ${windowDays} days.`
    );
  }

  function send(
    ret: AdminReturnRow,
    path: "approve" | "reject" | "inspect" | "refund",
    body: Record<string, unknown>,
    success: string
  ) {
    void list.act(
      () =>
        apiRequest(`/admin/returns/${ret.id}/${path}`, {
          method: path === "refund" ? "POST" : "PATCH",
          body: JSON.stringify(body),
        }),
      success
    );
  }

  function openDialog(step: Step, ret: AdminReturnRow) {
    setNote("");
    setAmount(itemsValue(ret).toFixed(2));
    setDialog({ step, ret });
  }

  function handleConfirm() {
    if (!dialog) return;
    const { step, ret } = dialog;
    setDialog(null);
    if (step === "reject") {
      send(ret, "reject", { adminNotes: note }, `${ret.returnNumber} rejected.`);
    } else if (step === "fail") {
      send(
        ret,
        "inspect",
        { inspectionPassed: false, inspectionNotes: note },
        `${ret.returnNumber} saved as not accepted. No refund will be given.`
      );
    } else {
      send(
        ret,
        "refund",
        { amount: Number(amount), reason: `Return ${ret.returnNumber}` },
        `Refund of ${formatINR(amount)} ${isCash(ret) ? "recorded" : "sent"} for ${ret.returnNumber}.`
      );
    }
  }

  async function handleSchedulePickup(e: FormEvent) {
    e.preventDefault();
    if (!pickupTarget) return;
    const target = pickupTarget;
    const ok = await list.act(
      () =>
        apiRequest(`/admin/returns/${target.id}/pickup`, {
          method: "PATCH",
          body: JSON.stringify({
            pickupCarrier: pickupCarrier.trim(),
            pickupTrackingNumber: pickupTracking.trim(),
          }),
        }),
      `Pickup scheduled for ${target.returnNumber}.`
    );
    if (ok) {
      setPickupTarget(null);
      setPickupCarrier("");
      setPickupTracking("");
    }
  }

  async function handleSelectExchange(e: FormEvent) {
    e.preventDefault();
    if (!exchangeTarget || !exchangeProductId) return;
    const target = exchangeTarget;
    const ok = await list.act(
      () =>
        apiRequest(`/admin/returns/${target.id}/exchange`, {
          method: "PATCH",
          body: JSON.stringify({
            productId: exchangeProductId,
            notes: exchangeNotes.trim() || undefined,
          }),
        }),
      `Exchange product selected for ${target.returnNumber}.`
    );
    if (ok) {
      setExchangeTarget(null);
      setExchangeProductId("");
      setExchangeNotes("");
    }
  }

  const dialogText = dialog && {
    reject: {
      title: `Reject ${dialog.ret.returnNumber}?`,
      description: "The customer is told that the return was not accepted.",
      confirm: "Reject Return",
    },
    fail: {
      title: "Item not in good condition?",
      description: "The return is closed without a refund.",
      confirm: "Don't Accept",
    },
    refund: {
      title: `Refund ${dialog.ret.returnNumber}?`,
      description: isCash(dialog.ret)
        ? "This was a cash order, so no money moves from here. Pay the customer yourself first (UPI or bank transfer), then record it."
        : "The money goes back to the customer through Razorpay. This can't be undone.",
      confirm: isCash(dialog.ret) ? "Record Refund" : "Send Refund",
    },
  }[dialog.step];

  const button = (
    label: string,
    tone: "good" | "bad" | "neutral",
    onClick: () => void
  ) => (
    <button
      type="button"
      disabled={list.busy}
      onClick={onClick}
      className={`whitespace-nowrap rounded-lg border px-2.5 py-1 text-xs font-medium disabled:opacity-50 ${
        tone === "good"
          ? "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
          : tone === "bad"
            ? "border-red-200 text-red-600 hover:bg-red-50"
            : "border-slate-200 text-slate-700 hover:bg-slate-50"
      }`}
    >
      {label}
    </button>
  );

  return (
    <AdminShell
      title="Returns, Refunds & Exchanges"
      headerFilter={
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-9 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700"
        >
          <option value="">All Statuses</option>
          <option value="REQUESTED">Requested</option>
          <option value="APPROVED">Approved</option>
          <option value="ITEM_RECEIVED">Item Received / Inspected</option>
          <option value="REFUNDED">Refunded</option>
          <option value="REJECTED">Rejected</option>
          <option value="CANCELLED">Cancelled</option>
        </select>
      }
    >
      <div className="space-y-5">
        <form
          onSubmit={handleSaveWindow}
          className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 text-sm shadow-sm"
        >
          <div>
            <label htmlFor="return-window" className={adminFormLabelClass}>
              Return eligibility period (days after delivery)
            </label>
            <input
              id="return-window"
              type="number"
              required
              min={1}
              max={90}
              value={windowDays}
              onChange={(e) => setWindowDays(e.target.value)}
              className={`${adminInputClass} max-w-[7rem]`}
            />
          </div>
          <button
            type="submit"
            disabled={list.busy}
            className={adminPrimaryButtonClass}
          >
            Save
          </button>
        </form>

        <AdminNotice error={list.error} notice={list.notice} />

        {pickupTarget && (
          <form
            onSubmit={handleSchedulePickup}
            className="space-y-3 rounded-2xl border border-teal-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Schedule Return Pickup · {pickupTarget.returnNumber}
              </h3>
              <button
                type="button"
                onClick={() => setPickupTarget(null)}
                className={adminSecondaryButtonClass}
              >
                Close
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                placeholder="Pickup Courier (e.g. Shiprocket / Delhivery)"
                value={pickupCarrier}
                onChange={(e) => setPickupCarrier(e.target.value)}
                className={adminInputClass}
              />
              <input
                type="text"
                required
                placeholder="Pickup Tracking / AWB #"
                value={pickupTracking}
                onChange={(e) => setPickupTracking(e.target.value)}
                className={adminInputClass}
              />
            </div>
            <button type="submit" disabled={list.busy} className={adminPrimaryButtonClass}>
              Save Pickup Tracking
            </button>
          </form>
        )}

        {exchangeTarget && (
          <form
            onSubmit={handleSelectExchange}
            className="space-y-3 rounded-2xl border border-teal-200 bg-white p-4 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                Select Exchange Replacement Product · {exchangeTarget.returnNumber}
              </h3>
              <button
                type="button"
                onClick={() => setExchangeTarget(null)}
                className={adminSecondaryButtonClass}
              >
                Close
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              <select
                required
                value={exchangeProductId}
                onChange={(e) => setExchangeProductId(e.target.value)}
                className={adminInputClass}
              >
                <option value="">Select replacement product...</option>
                {catalogProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.sku} · {p.name}
                  </option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Exchange notes (optional)"
                value={exchangeNotes}
                onChange={(e) => setExchangeNotes(e.target.value)}
                className={adminInputClass}
              />
            </div>
            <button type="submit" disabled={list.busy} className={adminPrimaryButtonClass}>
              Confirm Exchange Product
            </button>
          </form>
        )}

        <AdminTable
          columns={[
            "Return",
            "Customer & Items",
            "Reason & Images",
            "Pickup & Exchange",
            "Refund History",
            "Status",
            "Actions",
          ]}
          loading={list.loading}
          isEmpty={list.items.length === 0}
          emptyText="No return requests yet."
          pagination={list.pagination}
          onPage={list.setPage}
        >
          {list.items.map((ret) => {
            const imgs = Array.isArray(ret.images) ? ret.images : [];
            return (
              <tr key={ret.id} className="align-top hover:bg-slate-50/70">
                <td className="p-3.5 font-mono font-semibold text-slate-900">
                  {ret.returnNumber}
                  <span className="block text-xs font-normal text-slate-500">
                    {ret.order.orderNumber}
                  </span>
                  <span className="block text-[11px] font-normal text-slate-400">
                    {formatDate(ret.requestedAt)}
                  </span>
                </td>
                <td className="max-w-xs p-3.5 text-xs text-slate-700">
                  <span className="block font-semibold text-slate-900">
                    {ret.user.email}
                  </span>
                  {ret.items.map((item) => (
                    <span key={item.id} className="mt-0.5 block line-clamp-2">
                      {item.quantity} × {item.orderItem.productName}
                    </span>
                  ))}
                </td>
                <td className="max-w-xs break-words p-3.5 text-xs text-slate-700">
                  {ret.reason}
                  {ret.customerNotes && (
                    <span className="mt-1 block text-slate-500">
                      {ret.customerNotes}
                    </span>
                  )}
                  {imgs.length > 0 && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {imgs.map((url, idx) => (
                        <a
                          key={idx}
                          href={url}
                          target="_blank"
                          rel="noreferrer"
                          className="block overflow-hidden rounded border border-slate-200"
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={url}
                            alt={`Return evidence ${idx + 1}`}
                            className="h-10 w-10 object-cover"
                          />
                        </a>
                      ))}
                    </div>
                  )}
                </td>
                <td className="p-3.5 text-xs text-slate-700">
                  {ret.pickupCarrier ? (
                    <div>
                      <span className="font-semibold">{ret.pickupCarrier}</span>
                      <span className="block font-mono text-[11px] text-slate-500">
                        {ret.pickupTrackingNumber ?? "Pending"}
                      </span>
                    </div>
                  ) : (
                    <span className="text-slate-400">No pickup yet</span>
                  )}
                  {ret.exchange && (
                    <div className="mt-1.5 rounded bg-teal-50 p-1.5 text-[11px] text-teal-900">
                      <strong>Exchange:</strong> {ret.exchange.productName}
                    </div>
                  )}
                </td>
                <td className="p-3.5 text-xs">
                  {ret.refunds.length === 0 ? (
                    <span className="text-slate-400">—</span>
                  ) : (
                    <div className="space-y-1">
                      {ret.refunds.map((rf) => (
                        <div key={rf.id} className="font-mono text-[11px]">
                          <span className="font-bold text-slate-900">
                            {formatINR(rf.amount)}
                          </span>{" "}
                          · {statusLabel(rf.status)}
                          {rf.providerRefundId && (
                            <span className="block text-[10px] text-slate-500">
                              {rf.providerRefundId}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </td>
                <td className="p-3.5">
                  <StatusPill status={ret.status} label={returnStatusLabel(ret)} />
                </td>
                <td className="p-3.5">
                  <div className="flex flex-wrap justify-end gap-1.5">
                    {ret.status === "REQUESTED" && (
                      <>
                        {button("Approve", "good", () =>
                          send(
                            ret,
                            "approve",
                            {},
                            `${ret.returnNumber} approved. Check the item when it arrives.`
                          )
                        )}
                        {button("Reject", "bad", () => openDialog("reject", ret))}
                      </>
                    )}
                    {ret.status === "APPROVED" && (
                      <>
                        {button("Pickup", "neutral", () => {
                          setPickupTarget(ret);
                          setPickupCarrier(ret.pickupCarrier ?? "");
                          setPickupTracking(ret.pickupTrackingNumber ?? "");
                        })}
                        {button("Received, item OK", "good", () =>
                          send(
                            ret,
                            "inspect",
                            { inspectionPassed: true },
                            `${ret.returnNumber} received & stock restored. You can refund or exchange it now.`
                          )
                        )}
                        {button("Received, not OK", "bad", () =>
                          openDialog("fail", ret)
                        )}
                      </>
                    )}
                    {(ret.status === "APPROVED" ||
                      ret.status === "ITEM_RECEIVED") &&
                      button("Exchange", "neutral", () => {
                        setExchangeTarget(ret);
                        setExchangeProductId(ret.exchange?.productId ?? "");
                        setExchangeNotes(ret.exchange?.notes ?? "");
                      })}
                    {ret.status === "ITEM_RECEIVED" &&
                      ret.inspectionPassed &&
                      !refundStarted(ret) &&
                      button("Refund", "good", () => openDialog("refund", ret))}
                  </div>
                </td>
              </tr>
            );
          })}
        </AdminTable>
      </div>

      {dialog && dialogText && (
        <ConfirmDialog
          open
          title={dialogText.title}
          description={dialogText.description}
          confirmLabel={dialogText.confirm}
          onConfirm={handleConfirm}
          onCancel={() => setDialog(null)}
        >
          {dialog.step === "refund" ? (
            <label className="block">
              <span className={adminFormLabelClass}>Amount *</span>
              <input
                type="number"
                required
                min="1"
                max={dialog.ret.order.grandTotal}
                step="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className={adminInputClass}
              />
            </label>
          ) : (
            <label className="block">
              <span className={adminFormLabelClass}>Reason *</span>
              <input
                type="text"
                required
                minLength={3}
                maxLength={500}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                className={adminInputClass}
              />
            </label>
          )}
        </ConfirmDialog>
      )}
    </AdminShell>
  );
}
