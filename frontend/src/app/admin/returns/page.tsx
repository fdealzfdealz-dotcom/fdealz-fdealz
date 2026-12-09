"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Container } from "@/components";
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
        "/admin/returns"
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
    <main className="min-h-screen bg-slate-50 p-6">
      <Container className="max-w-6xl space-y-5">
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <Link href="/admin" className="text-xs text-slate-500 hover:underline">
            ← Back to Admin Portal
          </Link>
          <h1 className="mt-1 text-xl font-bold text-slate-900">
            Returns & Refunds Management
          </h1>
        </div>

        <form
          onSubmit={handleSaveWindow}
          className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 text-sm shadow-sm"
        >
          <label className="font-medium text-slate-700">
            Global Return Window (days):
          </label>
          <input
            type="number"
            min={1}
            max={90}
            value={windowDays}
            onChange={(e) => setWindowDays(e.target.value)}
            className="w-24 rounded border border-slate-300 px-3 py-1.5"
          />
          <button
            type="submit"
            className="rounded bg-slate-900 px-3 py-1.5 text-xs font-medium text-white"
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

        <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          {loading ? (
            <p className="text-sm text-slate-500">Loading return requests...</p>
          ) : returns.length === 0 ? (
            <p className="text-sm text-slate-500">No return requests found.</p>
          ) : (
            returns.map((ret) => (
              <div
                key={ret.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 p-4 text-sm"
              >
                <div>
                  <p className="font-mono font-semibold text-slate-900">
                    {ret.returnNumber} · {ret.status}
                  </p>
                  <p className="text-xs text-slate-500">
                    Order: {ret.order.orderNumber} · {ret.user.email} · Reason:{" "}
                    {ret.reason}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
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
              </div>
            ))
          )}
        </div>
      </Container>
    </main>
  );
}
