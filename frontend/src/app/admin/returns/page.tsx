"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  AdminNotice,
  AdminTable,
  StatusPill,
} from "@/components/admin/AdminList";
import { AdminShell } from "@/components/admin/AdminShell";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import {
  adminFormLabelClass,
  adminInputClass,
  adminPrimaryButtonClass,
} from "@/components/admin/formStyles";
import { useAdminList } from "@/components/admin/useAdminList";
import { apiRequest } from "@/services";
import { formatINR } from "@/utils";

interface AdminReturnRow {
  id: string;
  returnNumber: string;
  status: string;
  reason: string;
  customerNotes: string | null;
  inspectionPassed: boolean | null;
  order: {
    orderNumber: string;
    subtotal: string;
    discountTotal: string;
    grandTotal: string;
    payments: Array<{ provider: string }>;
  };
  user: { email: string };
  refunds: Array<{ status: string }>;
  items: Array<{
    id: string;
    quantity: number;
    orderItem: { productName: string; quantity: number; totalPrice: string };
  }>;
}

type Step = "reject" | "fail" | "refund";

/** What the customer paid for the returned units: GST included, coupon taken off. */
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
  const [windowDays, setWindowDays] = useState("7");
  const [dialog, setDialog] = useState<{ step: Step; ret: AdminReturnRow } | null>(
    null
  );
  const [note, setNote] = useState("");
  const [amount, setAmount] = useState("");
  const list = useAdminList<AdminReturnRow>("/admin/returns");

  useEffect(() => {
    apiRequest<{ data?: { returnWindowDays: number } }>("/admin/returns/settings")
      .then(({ data }) => {
        if (data) setWindowDays(String(data.returnWindowDays));
      })
      .catch(() => undefined);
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
    tone: "good" | "bad",
    onClick: () => void
  ) => (
    <button
      type="button"
      disabled={list.busy}
      onClick={onClick}
      className={`whitespace-nowrap rounded-lg border px-2.5 py-1 text-xs font-medium disabled:opacity-50 ${
        tone === "good"
          ? "border-emerald-200 text-emerald-700 hover:bg-emerald-50"
          : "border-red-200 text-red-600 hover:bg-red-50"
      }`}
    >
      {label}
    </button>
  );

  return (
    <AdminShell title="Returns & Refunds">
      <div className="space-y-5">
        <form
          onSubmit={handleSaveWindow}
          className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 text-sm shadow-sm"
        >
          <div>
            <label htmlFor="return-window" className={adminFormLabelClass}>
              Customers can return within (days)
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

        <AdminTable
          columns={["Return", "Customer", "Items", "Reason", "Status", "Actions"]}
          loading={list.loading}
          isEmpty={list.items.length === 0}
          emptyText="No return requests yet."
          pagination={list.pagination}
          onPage={list.setPage}
        >
          {list.items.map((ret) => (
            <tr key={ret.id} className="align-top hover:bg-slate-50/70">
              <td className="p-3.5 font-mono font-semibold text-slate-900">
                {ret.returnNumber}
                <span className="block text-xs font-normal text-slate-500">
                  {ret.order.orderNumber}
                </span>
              </td>
              <td className="p-3.5 text-xs text-slate-600">{ret.user.email}</td>
              <td className="max-w-xs p-3.5 text-xs text-slate-700">
                {ret.items.map((item) => (
                  <span key={item.id} className="line-clamp-2">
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
                      {button("Received, item OK", "good", () =>
                        send(
                          ret,
                          "inspect",
                          { inspectionPassed: true },
                          `${ret.returnNumber} received. You can refund it now.`
                        )
                      )}
                      {button("Received, not OK", "bad", () =>
                        openDialog("fail", ret)
                      )}
                    </>
                  )}
                  {ret.status === "ITEM_RECEIVED" &&
                    ret.inspectionPassed &&
                    !refundStarted(ret) &&
                    button("Refund", "good", () => openDialog("refund", ret))}
                </div>
              </td>
            </tr>
          ))}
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
