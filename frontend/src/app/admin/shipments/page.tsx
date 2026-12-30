"use client";

import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import {
  AdminNotice,
  AdminTable,
  StatusPill,
  statusLabel,
} from "@/components/admin/AdminList";
import type { AdminOrder } from "@/components/admin/AdminOrderDetail";
import { AdminShell } from "@/components/admin/AdminShell";
import { ConfirmDialog } from "@/components/admin/ConfirmDialog";
import {
  adminFormCardClass,
  adminFormLabelClass,
  adminInputClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
  adminSelectClass,
} from "@/components/admin/formStyles";
import { useAdminList } from "@/components/admin/useAdminList";
import { ApiClientError, apiRequest } from "@/services";
import type { ApiResponse } from "@/types";
import { formatINR } from "@/utils";
import { formatDate } from "@/utils/format";
import { needsPayment } from "@/utils/order";

interface ShipmentRow {
  id: string;
  carrier: string;
  awbCode: string | null;
  trackingNumber: string | null;
  shiprocketShipmentId: string | null;
  labelUrl: string | null;
  estimatedDeliveryAt?: string | null;
  status: string;
  order: { id: string; orderNumber: string; status: string };
}

interface LocationRate {
  prefixOrState: string;
  fee: number;
  estimatedDays: number;
}

interface ShippingConfig {
  freeShippingThreshold: number;
  metroShippingFee: number;
  standardShippingFee: number;
  weightChargePerKg: number;
  freeWeightLimitKg: number;
  metroEstimatedDays: number;
  standardEstimatedDays: number;
  codEnabled: boolean;
  codMaxOrderAmount: number;
  codFee: number;
  blockedPinPrefixes: string[];
  serviceablePincodes: string[];
  locationRates: LocationRate[];
}

interface ReturnPickupRow {
  id: string;
  returnNumber: string;
  status: string;
  pickupCarrier: string | null;
  pickupTrackingNumber: string | null;
  requestedAt: string;
  order: { orderNumber: string };
}

const OPEN_STATUSES = ["PENDING", "CONFIRMED", "PROCESSING", "PACKED"];

const PARCEL_FIELDS = [
  { key: "weightKg", label: "Weight (kg)", initial: "0.5" },
  { key: "lengthCm", label: "Length (cm)", initial: "20" },
  { key: "breadthCm", label: "Breadth (cm)", initial: "15" },
  { key: "heightCm", label: "Height (cm)", initial: "10" },
];

const smallButton =
  "whitespace-nowrap rounded-lg border border-slate-300 px-2.5 py-1 text-xs hover:bg-slate-50 disabled:opacity-50";

export default function AdminShipmentsPage() {
  const [activeTab, setActiveTab] = useState<"shipments" | "config" | "returns">("shipments");
  const list = useAdminList<ShipmentRow>("/admin/shipments");
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [orderId, setOrderId] = useState("");
  const [parcel, setParcel] = useState<Record<string, string>>(
    Object.fromEntries(PARCEL_FIELDS.map((f) => [f.key, f.initial]))
  );
  const [cancelling, setCancelling] = useState<ShipmentRow | null>(null);

  const [config, setConfig] = useState<ShippingConfig | null>(null);
  const [blockedText, setBlockedText] = useState("");
  const [allowlistText, setAllowlistText] = useState("");
  const [savingConfig, setSavingConfig] = useState(false);
  const [configNotice, setConfigNotice] = useState<string | null>(null);
  const [configError, setConfigError] = useState<string | null>(null);

  const [testPin, setTestPin] = useState("500001");
  const [testSubtotal, setTestSubtotal] = useState("500");
  const [pinResult, setPinResult] = useState<string | null>(null);

  const [returnsList, setReturnsList] = useState<ReturnPickupRow[]>([]);

  useEffect(() => {
    Promise.all(
      OPEN_STATUSES.map((status) =>
        apiRequest<ApiResponse<{ items: AdminOrder[] }>>(
          `/admin/orders?limit=100&status=${status}`
        )
      )
    )
      .then((pages) =>
        setOrders(
          pages
            .flatMap((res) => res.data?.items ?? [])
            .filter(
              (order) =>
                !needsPayment(order) &&
                !order.shipments?.some((s) => s.status !== "RETURNED")
            )
        )
      )
      .catch(() => undefined);
  }, [list.items]);

  useEffect(() => {
    if (activeTab === "config" && !config) {
      apiRequest<ApiResponse<ShippingConfig>>("/admin/shipments/config")
        .then((res) => {
          if (res.data) {
            setConfig(res.data);
            setBlockedText((res.data.blockedPinPrefixes ?? []).join(", "));
            setAllowlistText((res.data.serviceablePincodes ?? []).join(", "));
          }
        })
        .catch(() => {});
    }
    if (activeTab === "returns") {
      apiRequest<ApiResponse<{ items: ReturnPickupRow[] }>>(
        "/admin/returns?limit=50"
      )
        .then((res) => setReturnsList(res.data?.items ?? []))
        .catch(() => {});
    }
  }, [activeTab, config]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    const created = await list.act(
      () =>
        apiRequest("/admin/shipments", {
          method: "POST",
          body: JSON.stringify({ orderId, ...parcel }),
        }),
      "Shipment created. Assign a courier next."
    );
    if (created) setOrderId("");
  }

  const runAction = (shipment: ShipmentRow, path: string, success: string) =>
    void list.act(
      () =>
        apiRequest(`/admin/shipments/${shipment.id}/${path}`, {
          method: "POST",
          body: JSON.stringify({}),
        }),
      success
    );

  async function handleSaveConfig(e: FormEvent) {
    e.preventDefault();
    if (!config) return;
    setSavingConfig(true);
    setConfigError(null);
    setConfigNotice(null);
    try {
      const payload: ShippingConfig = {
        ...config,
        blockedPinPrefixes: blockedText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
        serviceablePincodes: allowlistText
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean),
      };
      const res = await apiRequest<ApiResponse<ShippingConfig>>(
        "/admin/shipments/config",
        {
          method: "PUT",
          body: JSON.stringify(payload),
        }
      );
      if (res.data) setConfig(res.data);
      setConfigNotice("Shipping, pincode, weight & COD rules saved.");
    } catch (err) {
      setConfigError(
        err instanceof ApiClientError ? err.message : "Failed to save config"
      );
    } finally {
      setSavingConfig(false);
    }
  }

  async function handleCheckPincode() {
    setPinResult(null);
    try {
      const res = await apiRequest<
        ApiResponse<{
          serviceable: boolean;
          estimatedDays: number;
          codAvailable: boolean;
          shippingFee: number;
        }>
      >(
        `/checkout/shipping-check?pinCode=${encodeURIComponent(testPin)}&subtotal=${encodeURIComponent(testSubtotal)}`
      );
      if (res.data) {
        setPinResult(
          `Serviceable · Fee: ${formatINR(res.data.shippingFee)} · ETA: ${res.data.estimatedDays} days · COD: ${res.data.codAvailable ? "Available" : "Disabled"}`
        );
      }
    } catch (err) {
      setPinResult(
        err instanceof ApiClientError ? err.message : "Not serviceable"
      );
    }
  }

  return (
    <AdminShell title="Shipping & Delivery Management">
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
          {[
            { id: "shipments" as const, label: "Shipments & Courier Integration" },
            { id: "config" as const, label: "Shipping, Pincode, Weight & COD Rules" },
            { id: "returns" as const, label: "Return Pickups" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                activeTab === tab.id
                  ? "bg-teal-700 text-white"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === "shipments" && (
          <>
            <form onSubmit={handleCreate} className={adminFormCardClass}>
              <h2 className="text-sm font-bold text-slate-900">
                Book a courier through Shiprocket
              </h2>
              <div className="grid items-end gap-3 sm:grid-cols-6">
                <div className="sm:col-span-2">
                  <label htmlFor="ship-order" className={adminFormLabelClass}>
                    Order *
                  </label>
                  <select
                    id="ship-order"
                    required
                    value={orderId}
                    onChange={(e) => setOrderId(e.target.value)}
                    className={adminSelectClass}
                  >
                    <option value="">
                      {orders.length > 0 ? "Select order" : "No orders waiting"}
                    </option>
                    {orders.map((order) => (
                      <option key={order.id} value={order.id}>
                        {order.orderNumber} · {order.shippingAddressSnapshot.fullName},{" "}
                        {order.shippingAddressSnapshot.city} (
                        {statusLabel(order.status)})
                      </option>
                    ))}
                  </select>
                </div>
                {PARCEL_FIELDS.map(({ key, label }) => (
                  <div key={key}>
                    <label htmlFor={`ship-${key}`} className={adminFormLabelClass}>
                      {label} *
                    </label>
                    <input
                      id={`ship-${key}`}
                      type="number"
                      required
                      min="0.01"
                      step="any"
                      value={parcel[key]}
                      onChange={(e) => setParcel({ ...parcel, [key]: e.target.value })}
                      className={adminInputClass}
                    />
                  </div>
                ))}
              </div>
              <button
                type="submit"
                disabled={list.busy}
                className={adminPrimaryButtonClass}
              >
                Create Shipment
              </button>
            </form>

            <AdminNotice error={list.error} notice={list.notice} />

            <AdminTable
              columns={[
                "Order",
                "Courier",
                "Tracking / ETA",
                "Status",
                "Actions",
              ]}
              loading={list.loading}
              isEmpty={list.items.length === 0}
              emptyText="No shipments created yet."
              pagination={list.pagination}
              onPage={list.setPage}
            >
              {list.items.map((s) => {
                const closed = s.status === "RETURNED" || s.status === "DELIVERED";
                return (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="p-3.5 font-mono font-semibold text-slate-900">
                      {s.order.orderNumber}
                    </td>
                    <td className="p-3.5 text-xs text-slate-700">{s.carrier}</td>
                    <td className="p-3.5 text-xs text-slate-600">
                      <span className="block font-mono">
                        {s.trackingNumber ?? s.awbCode ?? "Not assigned"}
                      </span>
                      {s.estimatedDeliveryAt && (
                        <span className="block text-[11px] text-teal-700">
                          ETA: {formatDate(s.estimatedDeliveryAt)}
                        </span>
                      )}
                    </td>
                    <td className="p-3.5">
                      <StatusPill
                        status={s.status}
                        label={
                          s.status === "RETURNED" ? "Cancelled / returned" : undefined
                        }
                      />
                    </td>
                    <td className="p-3.5">
                      {s.shiprocketShipmentId ? (
                        <div className="flex flex-wrap justify-end gap-1.5">
                          {!closed && !s.awbCode && (
                            <button
                              type="button"
                              disabled={list.busy}
                              onClick={() =>
                                runAction(s, "assign-awb", "Courier assigned.")
                              }
                              className={smallButton}
                            >
                              Assign Courier
                            </button>
                          )}
                          {s.labelUrl ? (
                            <a
                              href={s.labelUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs text-teal-800"
                            >
                              Print Label
                            </a>
                          ) : (
                            !closed &&
                            s.awbCode && (
                              <button
                                type="button"
                                disabled={list.busy}
                                onClick={() =>
                                  runAction(s, "label", "Label is ready.")
                                }
                                className={smallButton}
                              >
                                Create Label
                              </button>
                            )
                          )}
                          {!closed && s.awbCode && (
                            <>
                              <button
                                type="button"
                                disabled={list.busy}
                                onClick={() =>
                                  runAction(s, "pickup", "Pickup requested.")
                                }
                                className={smallButton}
                              >
                                Request Pickup
                              </button>
                              <button
                                type="button"
                                disabled={list.busy}
                                onClick={() =>
                                  runAction(s, "sync-tracking", "Tracking updated.")
                                }
                                className={smallButton}
                              >
                                Update Tracking
                              </button>
                            </>
                          )}
                          {!closed && (
                            <button
                              type="button"
                              disabled={list.busy}
                              onClick={() => setCancelling(s)}
                              className="rounded-lg border border-red-200 px-2.5 py-1 text-xs text-red-600 hover:bg-red-50 disabled:opacity-50"
                            >
                              Cancel
                            </button>
                          )}
                        </div>
                      ) : (
                        <p className="text-right text-xs text-slate-500">
                          Added manually
                        </p>
                      )}
                    </td>
                  </tr>
                );
              })}
            </AdminTable>
          </>
        )}

        {activeTab === "config" && config && (
          <div className="space-y-5">
            <AdminNotice error={configError} notice={configNotice} />
            <form onSubmit={handleSaveConfig} className={`${adminFormCardClass} space-y-5`}>
              <h2 className="text-sm font-bold text-slate-900">
                Shipping Charges, Free Threshold, Weight &amp; COD Rules
              </h2>
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <label>
                  <span className={adminFormLabelClass}>Free Shipping Threshold (₹)</span>
                  <input
                    type="number"
                    min="0"
                    value={config.freeShippingThreshold}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        freeShippingThreshold: Number(e.target.value),
                      })
                    }
                    className={adminInputClass}
                  />
                </label>
                <label>
                  <span className={adminFormLabelClass}>Metro Shipping Fee (₹)</span>
                  <input
                    type="number"
                    min="0"
                    value={config.metroShippingFee}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        metroShippingFee: Number(e.target.value),
                      })
                    }
                    className={adminInputClass}
                  />
                </label>
                <label>
                  <span className={adminFormLabelClass}>Standard Shipping Fee (₹)</span>
                  <input
                    type="number"
                    min="0"
                    value={config.standardShippingFee}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        standardShippingFee: Number(e.target.value),
                      })
                    }
                    className={adminInputClass}
                  />
                </label>
                <label>
                  <span className={adminFormLabelClass}>Weight Surcharge (₹/kg)</span>
                  <input
                    type="number"
                    min="0"
                    value={config.weightChargePerKg}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        weightChargePerKg: Number(e.target.value),
                      })
                    }
                    className={adminInputClass}
                  />
                </label>
                <label>
                  <span className={adminFormLabelClass}>Base Weight Included (kg)</span>
                  <input
                    type="number"
                    min="0"
                    step="0.1"
                    value={config.freeWeightLimitKg}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        freeWeightLimitKg: Number(e.target.value),
                      })
                    }
                    className={adminInputClass}
                  />
                </label>
                <label>
                  <span className={adminFormLabelClass}>Metro ETA (Days)</span>
                  <input
                    type="number"
                    min="1"
                    value={config.metroEstimatedDays}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        metroEstimatedDays: Number(e.target.value),
                      })
                    }
                    className={adminInputClass}
                  />
                </label>
                <label>
                  <span className={adminFormLabelClass}>Standard ETA (Days)</span>
                  <input
                    type="number"
                    min="1"
                    value={config.standardEstimatedDays}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        standardEstimatedDays: Number(e.target.value),
                      })
                    }
                    className={adminInputClass}
                  />
                </label>
                <label>
                  <span className={adminFormLabelClass}>Max COD Order Amount (₹)</span>
                  <input
                    type="number"
                    min="0"
                    value={config.codMaxOrderAmount}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        codMaxOrderAmount: Number(e.target.value),
                      })
                    }
                    className={adminInputClass}
                  />
                </label>
              </div>

              <label className="flex items-center gap-2 text-xs font-semibold text-slate-700">
                <input
                  type="checkbox"
                  checked={config.codEnabled}
                  onChange={(e) =>
                    setConfig({ ...config, codEnabled: e.target.checked })
                  }
                />
                Enable Cash on Delivery (COD) across serviceable pincodes
              </label>

              <div className="grid gap-3 sm:grid-cols-2">
                <label>
                  <span className={adminFormLabelClass}>
                    Blocked PIN Prefixes (comma separated)
                  </span>
                  <input
                    type="text"
                    value={blockedText}
                    onChange={(e) => setBlockedText(e.target.value)}
                    placeholder="999, 000"
                    className={adminInputClass}
                  />
                </label>
                <label>
                  <span className={adminFormLabelClass}>
                    Restricted Serviceable Pincodes (leave empty for pan-India)
                  </span>
                  <input
                    type="text"
                    value={allowlistText}
                    onChange={(e) => setAllowlistText(e.target.value)}
                    placeholder="Optional: 500001, 560001"
                    className={adminInputClass}
                  />
                </label>
              </div>

              <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5">
                <div className="flex items-center justify-between">
                  <span className={adminFormLabelClass}>
                    Location-Wise Shipping Rates (by PIN Prefix)
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setConfig({
                        ...config,
                        locationRates: [
                          ...(config.locationRates ?? []),
                          { prefixOrState: "", fee: 99, estimatedDays: 5 },
                        ],
                      })
                    }
                    className={adminSecondaryButtonClass}
                  >
                    + Add Location Rate
                  </button>
                </div>
                {(config.locationRates ?? []).map((lr, idx) => (
                  <div key={idx} className="grid items-center gap-2 sm:grid-cols-4">
                    <input
                      type="text"
                      placeholder="PIN prefix (e.g. 79 for NE)"
                      value={lr.prefixOrState}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          locationRates: config.locationRates.map((x, i) =>
                            i === idx ? { ...x, prefixOrState: e.target.value } : x
                          ),
                        })
                      }
                      className={adminInputClass}
                    />
                    <input
                      type="number"
                      placeholder="Fee ₹"
                      value={lr.fee}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          locationRates: config.locationRates.map((x, i) =>
                            i === idx ? { ...x, fee: Number(e.target.value) } : x
                          ),
                        })
                      }
                      className={adminInputClass}
                    />
                    <input
                      type="number"
                      placeholder="ETA days"
                      value={lr.estimatedDays}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          locationRates: config.locationRates.map((x, i) =>
                            i === idx
                              ? { ...x, estimatedDays: Number(e.target.value) }
                              : x
                          ),
                        })
                      }
                      className={adminInputClass}
                    />
                    <button
                      type="button"
                      onClick={() =>
                        setConfig({
                          ...config,
                          locationRates: config.locationRates.filter(
                            (_, i) => i !== idx
                          ),
                        })
                      }
                      className="rounded-lg border border-red-200 px-2.5 py-1.5 text-xs text-red-600"
                    >
                      Remove
                    </button>
                  </div>
                ))}
              </div>

              <button
                type="submit"
                disabled={savingConfig}
                className={adminPrimaryButtonClass}
              >
                {savingConfig ? "Saving..." : "Save Shipping Rules"}
              </button>
            </form>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-wider text-teal-700">
                Live Pincode Serviceability &amp; Rate Tester
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={testPin}
                  onChange={(e) => setTestPin(e.target.value)}
                  placeholder="PIN code"
                  className={`${adminInputClass} w-32`}
                />
                <input
                  type="number"
                  value={testSubtotal}
                  onChange={(e) => setTestSubtotal(e.target.value)}
                  placeholder="Order ₹"
                  className={`${adminInputClass} w-32`}
                />
                <button
                  type="button"
                  onClick={() => void handleCheckPincode()}
                  className={adminSecondaryButtonClass}
                >
                  Check Pincode
                </button>
                {pinResult && (
                  <span className="text-xs font-semibold text-teal-800">
                    {pinResult}
                  </span>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === "returns" && (
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h2 className="text-sm font-bold text-slate-900">
                Return Pickup Management
              </h2>
              <Link
                href="/admin/returns"
                className="text-xs font-semibold text-teal-700 hover:underline"
              >
                Open Full Returns Console →
              </Link>
            </div>
            {returnsList.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">No return requests found.</p>
            ) : (
              <div className="mt-3 overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[11px] uppercase text-slate-500">
                    <tr>
                      <th className="p-3">Return #</th>
                      <th className="p-3">Order #</th>
                      <th className="p-3">Pickup Carrier</th>
                      <th className="p-3">Tracking</th>
                      <th className="p-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {returnsList.map((r) => (
                      <tr key={r.id}>
                        <td className="p-3 font-mono font-semibold text-slate-900">
                          {r.returnNumber}
                        </td>
                        <td className="p-3 font-mono text-slate-700">
                          {r.order.orderNumber}
                        </td>
                        <td className="p-3 text-slate-700">
                          {r.pickupCarrier ?? "Unassigned"}
                        </td>
                        <td className="p-3 font-mono text-slate-600">
                          {r.pickupTrackingNumber ?? "—"}
                        </td>
                        <td className="p-3">
                          <StatusPill status={r.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      <ConfirmDialog
        open={cancelling !== null}
        title={`Cancel the shipment of ${cancelling?.order.orderNumber}?`}
        description="Only the courier booking is cancelled. The order itself stays open."
        confirmLabel="Cancel Shipment"
        onConfirm={() => {
          if (cancelling) runAction(cancelling, "cancel", "Shipment cancelled.");
          setCancelling(null);
        }}
        onCancel={() => setCancelling(null)}
      />
    </AdminShell>
  );
}
