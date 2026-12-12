"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  adminFormLabelClass,
  adminInputClass,
  adminPrimaryButtonClass,
} from "@/components/admin/formStyles";
import { ApiClientError, apiRequest } from "@/services";
import type { ApiResponse } from "@/types";

interface AdminReturnRow {
  id: string;
  returnNumber: string;
  status: string;
  reason: string;
  inspectionPassed: boolean | null;
  order: { orderNumber: string; grandTotal: string };
  user: { email: string };
}

export default function AdminReturnsPage() {
  const [returns, setReturns] = useState<AdminReturnRow[]>([]);
  const [windowDays, setWindowDays] = useState("7");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const loadReturns = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest<ApiResponse<{ items: AdminReturnRow[] }>>(
        "/admin/returns?limit=100"
      );
      setReturns(res.data?.items ?? []);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Failed to load returns"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadReturns();
  }, [loadReturns]);

  useEffect(() => {
    apiRequest<ApiResponse<{ returnWindowDays: number }>>(
      "/admin/returns/settings"
    )
      .then((res) => {
        if (res.data) setWindowDays(String(res.data.returnWindowDays));
      })
      .catch(() => undefined);
  }, []);

  async function handleSaveWindow(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    try {
      await apiRequest("/admin/returns/settings", {
        method: "PUT",
        body: JSON.stringify({ returnWindowDays: Number(windowDays) }),
      });
      setMessage(`Return window updated to ${windowDays} days.`);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Update failed");
    }
  }

  async function handleAction(
    id: string,
    path: string,
    body: Record<string, unknown> = {}
  ) {
    setError(null);
    try {
      await apiRequest(`/admin/returns/${id}/${path}`, {
        method: path === "refund" ? "POST" : "PATCH",
        body: JSON.stringify(body),
      });
      await loadReturns();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Action failed");
    }
  }

  return (
    <AdminShell title="Returns & Refunds">
      <div className="space-y-5">

        <form
          onSubmit={handleSaveWindow}
          className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200/90 bg-white p-4 text-sm shadow-sm"
        >
          <div>
            <label className={adminFormLabelClass}>
              Global Return Window (Days)
            </label>
            <input
              type="number"
              min={1}
              max={90}
              value={windowDays}
              onChange={(e) => setWindowDays(e.target.value)}
              className={`${adminInputClass} w-28`}
            />
          </div>
          <button
            type="submit"
            className={adminPrimaryButtonClass}
          >
            Save Window
          </button>
        </form>

        {error && (
          <div className="rounded-md bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {message && (
          <div className="rounded-md bg-emerald-50 p-3 text-sm text-emerald-700">
            {message}
          </div>
        )}

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          {loading ? (
            <p className="p-5 text-sm text-slate-500">Loading return requests...</p>
          ) : returns.length === 0 ? (
            <p className="p-5 text-sm text-slate-500">No return requests found.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="p-3.5">Return #</th>
                  <th className="p-3.5">Order #</th>
                  <th className="p-3.5">Customer</th>
                  <th className="p-3.5">Reason</th>
                  <th className="p-3.5">Status</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {returns.map((ret) => (
                  <tr key={ret.id} className="hover:bg-slate-50/70">
                    <td className="p-3.5 font-mono font-semibold text-slate-900">
                      {ret.returnNumber}
                    </td>
                    <td className="p-3.5 font-mono text-xs text-slate-700">
                      {ret.order.orderNumber}
                    </td>
                    <td className="p-3.5 text-xs text-slate-600">
                      {ret.user.email}
                    </td>
                    <td className="p-3.5 text-xs text-slate-600">{ret.reason}</td>
                    <td className="p-3.5">
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {ret.status}
                      </span>
                    </td>
                    <td className="p-3.5">
                      <div className="flex flex-wrap justify-end gap-1.5">
                        {ret.status === "REQUESTED" && (
                          <>
                            <button
                              type="button"
                              onClick={() => handleAction(ret.id, "approve")}
                              className="rounded border border-emerald-200 px-2.5 py-1 text-xs text-emerald-700"
                            >
                              Approve
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAction(ret.id, "reject")}
                              className="rounded border border-red-200 px-2.5 py-1 text-xs text-red-600"
                            >
                              Reject
                            </button>
                          </>
                        )}
                        {ret.status === "APPROVED" && (
                          <button
                            type="button"
                            onClick={() =>
                              handleAction(ret.id, "inspect", {
                                inspectionPassed: true,
                                inspectionNotes: "Verified in good condition",
                              })
                            }
                            className="rounded border border-slate-300 px-2.5 py-1 text-xs"
                          >
                            Pass Inspection
                          </button>
                        )}
                        {ret.status === "ITEM_RECEIVED" && ret.inspectionPassed && (
                          <button
                            type="button"
                            onClick={() =>
                              handleAction(ret.id, "refund", {
                                amount: Number(ret.order.grandTotal),
                                reason: ret.reason,
                              })
                            }
                            className="rounded bg-teal-700 px-2.5 py-1 text-xs font-medium text-white"
                          >
                            Initiate Refund
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
