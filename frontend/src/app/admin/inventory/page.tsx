"use client";

import { useEffect, useState, type FormEvent } from "react";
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
import { formatDate } from "@/utils/format";

interface InventoryRow {
  id: string;
  variantId: string;
  quantityOnHand: number;
  quantityReserved: number;
  availableStock: number;
  reorderLevel: number;
  isLowStock: boolean;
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
}

interface Movement {
  id: string;
  type: string;
  quantityDelta: number;
  notes: string | null;
  createdAt: string;
  createdBy: { email: string } | null;
}

export default function AdminInventoryPage() {
  const [search, setSearch] = useState("");
  const [report, setReport] = useState<InventoryReport | null>(null);
  const [editing, setEditing] = useState<InventoryRow | null>(null);
  const [quantity, setQuantity] = useState("");
  const [reorderLevel, setReorderLevel] = useState("");
  const [history, setHistory] = useState<Movement[] | null>(null);
  const list = useAdminList<InventoryRow>("/admin/inventory", { search });

  // The totals change with every edit, which also reloads the rows
  useEffect(() => {
    apiRequest<ApiResponse<InventoryReport>>("/admin/inventory/reports")
      .then((res) => setReport(res.data ?? null))
      .catch(() => undefined);
  }, [list.items]);

  function openEdit(row: InventoryRow) {
    setEditing(row);
    setQuantity(String(row.quantityOnHand));
    setReorderLevel(String(row.reorderLevel));
    setHistory(null);
    apiRequest<ApiResponse<{ items: Movement[] }>>(
      `/admin/inventory/${row.variantId}/history?limit=10`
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
      // This endpoint answers 200 and lists the rows it could not save
      const failure = data?.errors[0];
      if (failure) throw new ApiClientError(failure.message, 400);
    }, `Stock of ${editing.variant.sku} updated.`);
    if (saved) setEditing(null);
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

  const totals: Array<[string, number, string]> = report
    ? [
        ["Total SKUs", report.totalSkus, "text-slate-900"],
        ["Available Units", report.totalAvailable, "text-emerald-700"],
        ["Reserved Units", report.totalReserved, "text-amber-700"],
        ["Low-Stock Alerts", report.lowStockCount, "text-red-600"],
      ]
    : [];

  return (
    <AdminShell
      title="Inventory Management"
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search by SKU or product name..."
    >
      <div className="space-y-5">
        {report && (
          <div className="grid gap-4 sm:grid-cols-4">
            {totals.map(([label, value, color]) => (
              <div
                key={label}
                className="rounded-xl border border-slate-200 bg-white p-4 text-sm"
              >
                <p className="text-xs text-slate-500">{label}</p>
                <p className={`mt-1 text-xl font-bold ${color}`}>{value}</p>
              </div>
            ))}
          </div>
        )}

        <AdminNotice error={list.error} notice={list.notice} />

        {editing && (
          <form
            onSubmit={handleSave}
            className={`${adminFormCardClass} border-teal-300`}
          >
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Edit stock of {editing.variant.sku}
              </h2>
              <p className="text-xs text-slate-600">
                {editing.variant.product.name} ({editing.variant.name})
              </p>
            </div>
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
                {editing.quantityReserved > 0 && (
                  <p className="mt-1 text-xs text-slate-500">
                    {editing.quantityReserved} of these are held for open orders.
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="stock-reorder" className={adminFormLabelClass}>
                  Warn when stock falls to *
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
                Cancel
              </button>
            </div>
            <div className="border-t border-slate-100 pt-3 text-xs">
              <h3 className="font-semibold text-slate-900">Recent changes</h3>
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
          </form>
        )}

        <AdminTable
          columns={[
            "SKU",
            "Product",
            "Variant",
            "In Store",
            "Reserved",
            "Available",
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
              <td className="whitespace-nowrap p-3.5 font-mono text-xs font-medium text-slate-700">
                {row.variant.sku}
              </td>
              <td className="max-w-md p-3.5">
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
                {row.isLowStock && (
                  <span className="ml-2 rounded bg-red-50 px-1.5 py-0.5 text-[10px] text-red-600">
                    LOW
                  </span>
                )}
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
      </div>
    </AdminShell>
  );
}
