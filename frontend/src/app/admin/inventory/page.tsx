"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { PencilIcon } from "@/components/admin/AdminActionIcons";
import { AdminNotice, AdminTable, statusLabel } from "@/components/admin/AdminList";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  adminFormCardClass,
  adminFormLabelClass,
  adminIconButtonClass,
  adminInputClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/formStyles";
import { useAdminList } from "@/components/admin/useAdminList";
import { ApiClientError, apiRequest } from "@/services";
import type { ApiResponse } from "@/types";
import { env, formatINR } from "@/utils";
import { formatDate } from "@/utils/format";

interface InventoryRow {
  id: string;
  variantId: string;
  quantityOnHand: number;
  quantityReserved: number;
  availableStock: number;
  reorderLevel: number;
  isLowStock: boolean;
  isOutOfStock?: boolean;
  unitCost?: string;
  sellingPrice?: string;
  stockValuation?: string;
  retailValuation?: string;
  variant: {
    sku: string;
    name: string;
    product: { name: string };
  };
}

interface InventoryReport {
  totalSkus: number;
  totalAvailable: number;
  totalReserved: number;
  lowStockCount: number;
  outOfStockCount?: number;
  totalInventoryValuation?: string;
  totalRetailValuation?: string;
}

interface Movement {
  id: string;
  type: string;
  quantityDelta: number;
  referenceType?: string | null;
  referenceId?: string | null;
  notes: string | null;
  createdAt: string;
  createdBy: { email: string } | null;
  inventory?: {
    variant: {
      sku: string;
      name: string;
      product: { name: string };
    };
  };
}

export default function AdminInventoryPage() {
  const [search, setSearch] = useState("");
  const [stockFilter, setStockFilter] = useState<
    "all" | "in_stock" | "low_stock" | "out_of_stock"
  >("all");
  const [activeTab, setActiveTab] = useState<"stock" | "movements">("stock");
  const [report, setReport] = useState<InventoryReport | null>(null);

  const [editing, setEditing] = useState<InventoryRow | null>(null);
  const [quantity, setQuantity] = useState("");
  const [reorderLevel, setReorderLevel] = useState("");
  const [adjustType, setAdjustType] = useState<"RESTOCK" | "ADJUSTMENT" | "RETURN">("RESTOCK");
  const [adjustDelta, setAdjustDelta] = useState("");
  const [adjustNotes, setAdjustNotes] = useState("");
  const [history, setHistory] = useState<Movement[] | null>(null);

  const [selectedSkus, setSelectedSkus] = useState<string[]>([]);
  const [bulkQty, setBulkQty] = useState("");
  const [bulkReorder, setBulkReorder] = useState("");
  const [exporting, setExporting] = useState(false);

  const [movementTypeFilter, setMovementTypeFilter] = useState("");
  const [movements, setMovements] = useState<Movement[]>([]);
  const [movementsLoading, setMovementsLoading] = useState(false);

  const list = useAdminList<InventoryRow>("/admin/inventory", {
    search,
    stockFilter,
  });

  useEffect(() => {
    apiRequest<ApiResponse<InventoryReport>>("/admin/inventory/reports")
      .then((res) => setReport(res.data ?? null))
      .catch(() => undefined);
  }, [list.items]);

  const loadMovements = useCallback(async () => {
    setMovementsLoading(true);
    try {
      const params = new URLSearchParams({ limit: "50" });
      if (movementTypeFilter) params.set("type", movementTypeFilter);
      if (search) params.set("search", search);
      const res = await apiRequest<ApiResponse<{ items: Movement[] }>>(
        `/admin/inventory/movements?${params.toString()}`
      );
      setMovements(res.data?.items ?? []);
    } catch {
      setMovements([]);
    } finally {
      setMovementsLoading(false);
    }
  }, [movementTypeFilter, search]);

  useEffect(() => {
    if (activeTab === "movements") {
      void loadMovements();
    }
  }, [activeTab, loadMovements]);

  function openEdit(row: InventoryRow) {
    setEditing(row);
    setQuantity(String(row.quantityOnHand));
    setReorderLevel(String(row.reorderLevel));
    setAdjustDelta("");
    setAdjustNotes("");
    setHistory(null);
    apiRequest<ApiResponse<{ items: Movement[] }>>(
      `/admin/inventory/${row.variantId}/history?limit=15`
    )
      .then((res) => setHistory(res.data?.items ?? []))
      .catch(() => setHistory([]));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    if (!editing) return;
    const saved = await list.act(async () => {
      const { data } = await apiRequest<
        ApiResponse<{ errors: Array<{ message: string }> }>
      >("/admin/inventory/bulk-import", {
        method: "POST",
        body: JSON.stringify({
          items: [
            {
              sku: editing.variant.sku,
              quantityOnHand: Number(quantity),
              reorderLevel: Number(reorderLevel),
            },
          ],
        }),
      });
      const failure = data?.errors[0];
      if (failure) throw new ApiClientError(failure.message, 400);
    }, `Stock of ${editing.variant.sku} updated.`);
    if (saved) setEditing(null);
  }

  async function handleAdjustSubmit(e: FormEvent) {
    e.preventDefault();
    if (!editing || !adjustDelta.trim()) return;
    const delta = Number(adjustDelta);
    if (!delta) return;
    const ok = await list.act(
      () =>
        apiRequest("/admin/inventory/adjust", {
          method: "POST",
          body: JSON.stringify({
            variantId: editing.variantId,
            type: adjustType,
            quantityDelta: delta,
            notes: adjustNotes.trim() || `${adjustType} (${delta > 0 ? `+${delta}` : delta})`,
          }),
        }),
      `Adjusted ${editing.variant.sku} by ${delta > 0 ? `+${delta}` : delta} units.`
    );
    if (ok) {
      setAdjustDelta("");
      setAdjustNotes("");
      setEditing(null);
    }
  }

  function handleQuickRestock(row: InventoryRow) {
    void list.act(
      () =>
        apiRequest("/admin/inventory/adjust", {
          method: "POST",
          body: JSON.stringify({
            variantId: row.variantId,
            type: "RESTOCK",
            quantityDelta: 10,
            notes: "Quick restock (+10)",
          }),
        }),
      `10 units added to ${row.variant.sku}.`
    );
  }

  async function handleBulkUpdate() {
    if (selectedSkus.length === 0 || !bulkQty.trim()) return;
    const qty = Number(bulkQty);
    const ok = await list.act(async () => {
      const { data } = await apiRequest<
        ApiResponse<{ updatedCount: number; errors: Array<{ message: string }> }>
      >("/admin/inventory/bulk-import", {
        method: "POST",
        body: JSON.stringify({
          items: selectedSkus.map((sku) => ({
            sku,
            quantityOnHand: qty,
            ...(bulkReorder.trim() && { reorderLevel: Number(bulkReorder) }),
          })),
        }),
      });
      if (data?.errors?.[0]) throw new ApiClientError(data.errors[0].message, 400);
    }, `Updated stock for ${selectedSkus.length} SKU(s).`);
    if (ok) {
      setSelectedSkus([]);
      setBulkQty("");
      setBulkReorder("");
    }
  }

  async function handleExport(format: "csv" | "xlsx") {
    setExporting(true);
    try {
      const res = await fetch(
        `${env.apiBaseUrl}/admin/inventory/export?format=${format}`,
        { credentials: "include" }
      );
      if (!res.ok) throw new Error("Export failed");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `fdealz-inventory-${new Date().toISOString().slice(0, 10)}.${format === "xlsx" ? "xls" : "csv"}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  }

  return (
    <AdminShell
      title="Inventory Management"
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search by SKU or product name..."
      headerFilter={
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter stock level"
            value={stockFilter}
            onChange={(e) =>
              setStockFilter(
                e.target.value as "all" | "in_stock" | "low_stock" | "out_of_stock"
              )
            }
            className="h-9 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700"
          >
            <option value="all">All Stock</option>
            <option value="in_stock">In Stock</option>
            <option value="low_stock">Low-Stock Alerts</option>
            <option value="out_of_stock">Out-of-Stock Alerts</option>
          </select>
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExport("csv")}
            className="h-9 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-teal-600 disabled:opacity-50"
          >
            Export CSV
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => void handleExport("xlsx")}
            className="h-9 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:border-teal-600 disabled:opacity-50"
          >
            Export Excel
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        {report && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
            <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
              <p className="text-xs text-slate-500">Total SKUs</p>
              <p className="mt-1 text-xl font-bold text-slate-900">{report.totalSkus}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
              <p className="text-xs text-slate-500">Available Units</p>
              <p className="mt-1 text-xl font-bold text-emerald-700">{report.totalAvailable}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
              <p className="text-xs text-slate-500">Reserved Units</p>
              <p className="mt-1 text-xl font-bold text-amber-700">{report.totalReserved}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
              <p className="text-xs text-slate-500">Low-Stock Alerts</p>
              <p className="mt-1 text-xl font-bold text-amber-600">{report.lowStockCount}</p>
            </div>
            <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm">
              <p className="text-xs text-slate-500">Out-of-Stock Alerts</p>
              <p className="mt-1 text-xl font-bold text-red-600">{report.outOfStockCount ?? 0}</p>
            </div>
            <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-4 text-sm">
              <p className="text-xs text-teal-800">Inventory Valuation</p>
              <p className="mt-1 font-mono text-lg font-bold text-slate-900">
                {formatINR(report.totalInventoryValuation ?? 0)}
              </p>
              <p className="text-[10px] text-slate-500">
                Retail {formatINR(report.totalRetailValuation ?? 0)}
              </p>
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
          <button
            type="button"
            onClick={() => setActiveTab("stock")}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              activeTab === "stock"
                ? "bg-teal-700 text-white"
                : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            Stock Levels &amp; Valuation
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("movements")}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
              activeTab === "movements"
                ? "bg-teal-700 text-white"
                : "text-slate-700 hover:bg-slate-100"
            }`}
          >
            Stock-In &amp; Stock-Out History
          </button>
        </div>

        <AdminNotice error={list.error} notice={list.notice} />

        {activeTab === "movements" ? (
          <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-bold text-slate-900">
                Centralized Inventory Movement History
              </h2>
              <select
                value={movementTypeFilter}
                onChange={(e) => setMovementTypeFilter(e.target.value)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                <option value="">All Movements</option>
                <option value="RESTOCK">Stock-In (Restock)</option>
                <option value="SALE">Stock-Out (Sale)</option>
                <option value="RESERVE">Reserved</option>
                <option value="RELEASE">Released</option>
                <option value="RETURN">Returned</option>
                <option value="ADJUSTMENT">Adjustment</option>
              </select>
            </div>
            {movementsLoading ? (
              <p className="text-xs text-slate-500">Loading movement history...</p>
            ) : movements.length === 0 ? (
              <p className="text-xs text-slate-500">No inventory movements recorded.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                    <tr>
                      <th className="p-3">Date</th>
                      <th className="p-3">SKU</th>
                      <th className="p-3">Product</th>
                      <th className="p-3">Type</th>
                      <th className="p-3">Delta</th>
                      <th className="p-3">Notes / Reference</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {movements.map((m) => (
                      <tr key={m.id}>
                        <td className="whitespace-nowrap p-3 text-slate-500">
                          {formatDate(m.createdAt)}
                        </td>
                        <td className="whitespace-nowrap p-3 font-mono font-semibold text-slate-800">
                          {m.inventory?.variant.sku ?? "—"}
                        </td>
                        <td className="p-3 text-slate-700">
                          {m.inventory?.variant.product.name ?? "—"}
                        </td>
                        <td className="whitespace-nowrap p-3 font-semibold text-slate-800">
                          {statusLabel(m.type)}
                        </td>
                        <td
                          className={`whitespace-nowrap p-3 font-mono font-bold ${
                            m.quantityDelta > 0 ? "text-emerald-700" : "text-red-600"
                          }`}
                        >
                          {m.quantityDelta > 0 ? `+${m.quantityDelta}` : m.quantityDelta}
                        </td>
                        <td className="p-3 text-slate-600">
                          {m.notes ?? m.referenceId ?? "—"}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        ) : (
          <>
            {selectedSkus.length > 0 && (
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-teal-200 bg-teal-50/70 p-3">
                <span className="text-xs font-semibold text-teal-900">
                  {selectedSkus.length} SKU(s) selected
                </span>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="number"
                    min="0"
                    placeholder="Set On-Hand Qty"
                    value={bulkQty}
                    onChange={(e) => setBulkQty(e.target.value)}
                    className="w-36 rounded-lg border border-teal-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Reorder Level"
                    value={bulkReorder}
                    onChange={(e) => setBulkReorder(e.target.value)}
                    className="w-32 rounded-lg border border-teal-300 bg-white px-2.5 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    disabled={list.busy || !bulkQty.trim()}
                    onClick={() => void handleBulkUpdate()}
                    className={adminPrimaryButtonClass}
                  >
                    Apply Bulk Stock
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelectedSkus([])}
                    className={adminSecondaryButtonClass}
                  >
                    Clear
                  </button>
                </div>
              </div>
            )}

            {editing && (
              <div className={`${adminFormCardClass} border-teal-300 space-y-5`}>
                <div>
                  <h2 className="text-sm font-bold text-slate-900">
                    Manage Stock: {editing.variant.sku}
                  </h2>
                  <p className="text-xs text-slate-600">
                    {editing.variant.product.name} ({editing.variant.name}) · Cost{" "}
                    {formatINR(editing.unitCost ?? 0)}
                  </p>
                </div>

                <form onSubmit={handleSave} className="space-y-3 border-b border-slate-100 pb-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Set Exact Stock &amp; Alert Threshold
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div>
                      <label htmlFor="stock-quantity" className={adminFormLabelClass}>
                        Units in your store *
                      </label>
                      <input
                        id="stock-quantity"
                        type="number"
                        required
                        min={editing.quantityReserved}
                        step={1}
                        value={quantity}
                        onChange={(e) => setQuantity(e.target.value)}
                        className={adminInputClass}
                      />
                    </div>
                    <div>
                      <label htmlFor="stock-reorder" className={adminFormLabelClass}>
                        Low-stock alert threshold *
                      </label>
                      <input
                        id="stock-reorder"
                        type="number"
                        required
                        min={0}
                        step={1}
                        value={reorderLevel}
                        onChange={(e) => setReorderLevel(e.target.value)}
                        className={adminInputClass}
                      />
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={list.busy}
                      className={adminPrimaryButtonClass}
                    >
                      Save Stock
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditing(null)}
                      className={adminSecondaryButtonClass}
                    >
                      Close
                    </button>
                  </div>
                </form>

                <form onSubmit={handleAdjustSubmit} className="space-y-3 border-b border-slate-100 pb-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                    Stock-In / Stock-Out Adjustment
                  </p>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <select
                      value={adjustType}
                      onChange={(e) =>
                        setAdjustType(e.target.value as "RESTOCK" | "ADJUSTMENT" | "RETURN")
                      }
                      className={adminInputClass}
                    >
                      <option value="RESTOCK">Stock-In (Restock)</option>
                      <option value="ADJUSTMENT">Adjustment (+/-)</option>
                      <option value="RETURN">Return Restoration</option>
                    </select>
                    <input
                      type="number"
                      required
                      placeholder="Delta (e.g. +20 or -5)"
                      value={adjustDelta}
                      onChange={(e) => setAdjustDelta(e.target.value)}
                      className={adminInputClass}
                    />
                    <input
                      type="text"
                      placeholder="Reason / notes..."
                      value={adjustNotes}
                      onChange={(e) => setAdjustNotes(e.target.value)}
                      className={adminInputClass}
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={list.busy}
                    className={adminSecondaryButtonClass}
                  >
                    Record Adjustment
                  </button>
                </form>

                <div className="text-xs">
                  <h3 className="font-semibold text-slate-900">SKU Movement History</h3>
                  {!history ? (
                    <p className="mt-2 text-slate-500">Loading...</p>
                  ) : history.length === 0 ? (
                    <p className="mt-2 text-slate-500">No changes yet.</p>
                  ) : (
                    <ul className="mt-2 space-y-1.5 text-slate-600">
                      {history.map((move) => (
                        <li key={move.id} className="flex justify-between gap-4">
                          <span>
                            <span className="font-semibold tabular-nums text-slate-900">
                              {move.quantityDelta > 0 ? "+" : ""}
                              {move.quantityDelta}
                            </span>{" "}
                            · {move.notes ?? statusLabel(move.type)}
                            {move.createdBy && ` · ${move.createdBy.email}`}
                          </span>
                          <span className="flex-shrink-0 text-slate-500">
                            {formatDate(move.createdAt)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}

            <AdminTable
              columns={[
                "",
                "SKU",
                "Product",
                "Variant",
                "On Hand",
                "Reserved",
                "Available",
                "Cost / Value",
                "Actions",
              ]}
              loading={list.loading}
              isEmpty={list.items.length === 0}
              emptyText="No inventory records found."
              pagination={list.pagination}
              onPage={list.setPage}
            >
              {list.items.map((row) => (
                <tr key={row.id} className="hover:bg-slate-50/70">
                  <td className="p-3.5">
                    <input
                      type="checkbox"
                      aria-label={`Select ${row.variant.sku}`}
                      checked={selectedSkus.includes(row.variant.sku)}
                      onChange={() =>
                        setSelectedSkus((prev) =>
                          prev.includes(row.variant.sku)
                            ? prev.filter((x) => x !== row.variant.sku)
                            : [...prev, row.variant.sku]
                        )
                      }
                      className="h-4 w-4 rounded border-slate-300 text-teal-700"
                    />
                  </td>
                  <td className="whitespace-nowrap p-3.5 font-mono text-xs font-medium text-slate-700">
                    {row.variant.sku}
                  </td>
                  <td className="max-w-xs p-3.5">
                    <p
                      className="line-clamp-2 text-xs font-medium text-slate-800"
                      title={row.variant.product.name}
                    >
                      {row.variant.product.name}
                    </p>
                  </td>
                  <td className="whitespace-nowrap p-3.5">
                    <span className="inline-flex items-center rounded-md bg-teal-50 px-2 py-0.5 text-xs font-semibold text-teal-800 ring-1 ring-inset ring-teal-200">
                      {row.variant.name}
                    </span>
                  </td>
                  <td className="p-3.5 tabular-nums">{row.quantityOnHand}</td>
                  <td className="p-3.5 tabular-nums text-amber-700">
                    {row.quantityReserved}
                  </td>
                  <td className="whitespace-nowrap p-3.5 font-bold tabular-nums">
                    {row.availableStock}
                    {row.availableStock === 0 ? (
                      <span className="ml-2 rounded bg-red-100 px-1.5 py-0.5 text-[10px] text-red-700">
                        OUT
                      </span>
                    ) : row.isLowStock ? (
                      <span className="ml-2 rounded bg-amber-100 px-1.5 py-0.5 text-[10px] text-amber-800">
                        LOW
                      </span>
                    ) : null}
                  </td>
                  <td className="whitespace-nowrap p-3.5 font-mono text-xs text-slate-700">
                    <div>{formatINR(row.unitCost ?? 0)} / unit</div>
                    <div className="text-[11px] text-slate-500">
                      Val: {formatINR(row.stockValuation ?? 0)}
                    </div>
                  </td>
                  <td className="p-3.5">
                    <div className="flex justify-end gap-1.5">
                      <button
                        type="button"
                        disabled={list.busy}
                        onClick={() => handleQuickRestock(row)}
                        className="whitespace-nowrap rounded-lg border border-slate-300 px-2.5 py-1 text-xs hover:bg-slate-50 disabled:opacity-50"
                      >
                        +10
                      </button>
                      <button
                        type="button"
                        title="Edit stock"
                        aria-label={`Edit stock of ${row.variant.sku}`}
                        onClick={() => openEdit(row)}
                        className={adminIconButtonClass}
                      >
                        <PencilIcon />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </AdminTable>
          </>
        )}
      </div>
    </AdminShell>
  );
}
