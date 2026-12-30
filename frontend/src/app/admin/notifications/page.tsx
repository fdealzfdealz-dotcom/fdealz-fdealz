"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AdminNotice, statusLabel } from "@/components/admin/AdminList";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  adminFormCardClass,
  adminFormLabelClass,
  adminInputClass,
  adminPrimaryButtonClass,
} from "@/components/admin/formStyles";
import { ApiClientError, apiRequest } from "@/services";
import type { ApiResponse } from "@/types";
import { formatDate } from "@/utils/format";

interface NotificationItem {
  id: string;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  readAt: string | null;
  createdAt: string;
  user?: { email: string; firstName: string | null; lastName: string | null } | null;
}

interface NotificationConfig {
  emailEnabled: boolean;
  smsEnabled: boolean;
  smsProvider: string;
  smsSenderId: string;
  smsApiKey: string;
  whatsappEnabled: boolean;
  whatsappPhoneNumberId: string;
  whatsappAccessToken: string;
  lowStockAlertEmail: string;
  templates: Record<string, { subject: string; body: string }>;
}

const NOTIFICATION_TYPES = [
  { id: "", label: "All Types" },
  { id: "ORDER_CONFIRMED", label: "New Order" },
  { id: "PAYMENT_SUCCESS", label: "Payment Success" },
  { id: "PAYMENT_FAILED", label: "Payment Failure" },
  { id: "LOW_STOCK", label: "Low-Stock Alert" },
  { id: "ORDER_CANCELLED", label: "Cancellation" },
  { id: "RETURN_REFUND", label: "Return & Refund" },
  { id: "REGISTRATION", label: "Customer Registration" },
];

const TEMPLATE_LABELS: Record<string, string> = {
  NEW_ORDER: "New Order Confirmation",
  PAYMENT_SUCCESS: "Payment Success",
  PAYMENT_FAILED: "Payment Failure",
  LOW_STOCK: "Low-Stock Alert",
  ORDER_CANCELLED: "Order Cancellation",
  RETURN_REFUND: "Return & Refund Update",
  CUSTOMER_REGISTRATION: "Customer Registration",
};

export default function AdminNotificationsPage() {
  const [activeTab, setActiveTab] = useState<"history" | "templates" | "channels">("history");
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [typeFilter, setTypeFilter] = useState("");
  const [readFilter, setReadFilter] = useState<"all" | "unread" | "read">("all");
  const [loading, setLoading] = useState(true);

  const [config, setConfig] = useState<NotificationConfig | null>(null);
  const [savingConfig, setSavingConfig] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ scope: "all" });
      if (typeFilter) params.set("type", typeFilter);
      if (readFilter !== "all") params.set("isRead", readFilter);
      const res = await apiRequest<
        ApiResponse<{ items: NotificationItem[]; unreadCount: number }>
      >(`/admin/notifications?${params.toString()}`);
      setItems(res.data?.items ?? []);
      setUnreadCount(res.data?.unreadCount ?? 0);
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to load notifications");
    } finally {
      setLoading(false);
    }
  }, [typeFilter, readFilter]);

  useEffect(() => {
    void loadHistory();
  }, [loadHistory]);

  useEffect(() => {
    apiRequest<ApiResponse<NotificationConfig>>("/admin/notifications/settings")
      .then((res) => setConfig(res.data ?? null))
      .catch(() => {});
  }, []);

  async function toggleRead(item: NotificationItem) {
    setError(null);
    try {
      await apiRequest(`/admin/notifications/${item.id}/read`, {
        method: "PATCH",
        body: JSON.stringify({ isRead: !item.isRead }),
      });
      await loadHistory();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to update status");
    }
  }

  async function markAllRead() {
    setError(null);
    try {
      await apiRequest("/admin/notifications/mark-all-read", {
        method: "POST",
        body: JSON.stringify({}),
      });
      setNotice("All notifications marked as read.");
      await loadHistory();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Action failed");
    }
  }

  async function handleSaveConfig(e: FormEvent) {
    e.preventDefault();
    if (!config) return;
    setSavingConfig(true);
    setError(null);
    setNotice(null);
    try {
      const res = await apiRequest<ApiResponse<NotificationConfig>>(
        "/admin/notifications/settings",
        {
          method: "PUT",
          body: JSON.stringify(config),
        }
      );
      if (res.data) setConfig(res.data);
      setNotice("Notification templates & channel settings saved.");
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Failed to save settings");
    } finally {
      setSavingConfig(false);
    }
  }

  return (
    <AdminShell
      title="Notifications Management"
      headerFilter={
        activeTab === "history" ? (
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="h-9 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700"
            >
              {NOTIFICATION_TYPES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.label}
                </option>
              ))}
            </select>
            <select
              value={readFilter}
              onChange={(e) =>
                setReadFilter(e.target.value as "all" | "unread" | "read")
              }
              className="h-9 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700"
            >
              <option value="all">All ({items.length})</option>
              <option value="unread">Unread ({unreadCount})</option>
              <option value="read">Read</option>
            </select>
            <button
              type="button"
              onClick={() => void markAllRead()}
              className="h-9 rounded-full bg-teal-700 px-3.5 text-xs font-semibold text-white hover:bg-teal-800"
            >
              Mark All Read
            </button>
          </div>
        ) : undefined
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
          {[
            { id: "history" as const, label: `Notification History (${unreadCount} unread)` },
            { id: "templates" as const, label: "Email Notification Templates" },
            { id: "channels" as const, label: "SMS & WhatsApp Integration" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                activeTab === t.id
                  ? "bg-teal-700 text-white"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        <AdminNotice error={error} notice={notice} />

        {activeTab === "history" && (
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            {loading ? (
              <p className="p-5 text-sm text-slate-500">Loading notification history...</p>
            ) : items.length === 0 ? (
              <p className="p-5 text-sm text-slate-500">No notifications found.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {items.map((item) => (
                  <li
                    key={item.id}
                    className={`flex flex-wrap items-start justify-between gap-3 p-4 ${
                      item.isRead ? "bg-white" : "bg-teal-50/40"
                    }`}
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        {!item.isRead && (
                          <span className="h-2 w-2 rounded-full bg-teal-600" />
                        )}
                        <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-700">
                          {statusLabel(item.type)}
                        </span>
                        <span className="text-sm font-bold text-slate-900">
                          {item.title}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">{item.message}</p>
                      <p className="text-[11px] text-slate-400">
                        {formatDate(item.createdAt)}
                        {item.user?.email ? ` · ${item.user.email}` : ""}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void toggleRead(item)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                    >
                      {item.isRead ? "Mark Unread" : "Mark Read"}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {activeTab === "templates" && config && (
          <form onSubmit={handleSaveConfig} className={`${adminFormCardClass} space-y-4`}>
            <h2 className="text-sm font-bold text-slate-900">
              Email Notification Templates
            </h2>
            <div className="space-y-4">
              {Object.entries(TEMPLATE_LABELS).map(([key, label]) => {
                const tpl = config.templates[key] ?? { subject: "", body: "" };
                return (
                  <div
                    key={key}
                    className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/50 p-3.5"
                  >
                    <p className="text-xs font-bold text-slate-800">{label}</p>
                    <input
                      type="text"
                      placeholder="Email Subject"
                      value={tpl.subject}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          templates: {
                            ...config.templates,
                            [key]: { ...tpl, subject: e.target.value },
                          },
                        })
                      }
                      className={adminInputClass}
                    />
                    <textarea
                      rows={2}
                      placeholder="Email / Message Body"
                      value={tpl.body}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          templates: {
                            ...config.templates,
                            [key]: { ...tpl, body: e.target.value },
                          },
                        })
                      }
                      className={adminInputClass}
                    />
                  </div>
                );
              })}
            </div>
            <button
              type="submit"
              disabled={savingConfig}
              className={adminPrimaryButtonClass}
            >
              {savingConfig ? "Saving..." : "Save Email Templates"}
            </button>
          </form>
        )}

        {activeTab === "channels" && config && (
          <form onSubmit={handleSaveConfig} className={`${adminFormCardClass} space-y-5`}>
            <h2 className="text-sm font-bold text-slate-900">
              Email, SMS &amp; WhatsApp Integration Settings
            </h2>

            <div className="space-y-3 rounded-xl border border-slate-200 p-4">
              <label className="flex items-center gap-2 text-xs font-bold text-slate-800">
                <input
                  type="checkbox"
                  checked={config.emailEnabled}
                  onChange={(e) =>
                    setConfig({ ...config, emailEnabled: e.target.checked })
                  }
                />
                Enable Email Notifications (SMTP)
              </label>
              <label className="block">
                <span className={adminFormLabelClass}>
                  Low-Stock Alert Recipient Email
                </span>
                <input
                  type="email"
                  placeholder="alerts@fdealz.in"
                  value={config.lowStockAlertEmail}
                  onChange={(e) =>
                    setConfig({ ...config, lowStockAlertEmail: e.target.value })
                  }
                  className={adminInputClass}
                />
              </label>
            </div>

            <div className="space-y-3 rounded-xl border border-slate-200 p-4">
              <label className="flex items-center gap-2 text-xs font-bold text-slate-800">
                <input
                  type="checkbox"
                  checked={config.smsEnabled}
                  onChange={(e) =>
                    setConfig({ ...config, smsEnabled: e.target.checked })
                  }
                />
                Enable SMS Notifications
              </label>
              <div className="grid gap-3 sm:grid-cols-3">
                <label>
                  <span className={adminFormLabelClass}>SMS Provider</span>
                  <select
                    value={config.smsProvider}
                    onChange={(e) =>
                      setConfig({ ...config, smsProvider: e.target.value })
                    }
                    className={adminInputClass}
                  >
                    <option value="MSG91">MSG91</option>
                    <option value="TWILIO">Twilio</option>
                    <option value="GUPSHUP">Gupshup</option>
                  </select>
                </label>
                <label>
                  <span className={adminFormLabelClass}>Sender ID</span>
                  <input
                    type="text"
                    value={config.smsSenderId}
                    onChange={(e) =>
                      setConfig({ ...config, smsSenderId: e.target.value })
                    }
                    className={adminInputClass}
                  />
                </label>
                <label>
                  <span className={adminFormLabelClass}>API Key / Auth Token</span>
                  <input
                    type="password"
                    value={config.smsApiKey}
                    onChange={(e) =>
                      setConfig({ ...config, smsApiKey: e.target.value })
                    }
                    className={adminInputClass}
                  />
                </label>
              </div>
            </div>

            <div className="space-y-3 rounded-xl border border-slate-200 p-4">
              <label className="flex items-center gap-2 text-xs font-bold text-slate-800">
                <input
                  type="checkbox"
                  checked={config.whatsappEnabled}
                  onChange={(e) =>
                    setConfig({ ...config, whatsappEnabled: e.target.checked })
                  }
                />
                Enable WhatsApp Business API Notifications
              </label>
              <div className="grid gap-3 sm:grid-cols-2">
                <label>
                  <span className={adminFormLabelClass}>Phone Number ID</span>
                  <input
                    type="text"
                    value={config.whatsappPhoneNumberId}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        whatsappPhoneNumberId: e.target.value,
                      })
                    }
                    className={adminInputClass}
                  />
                </label>
                <label>
                  <span className={adminFormLabelClass}>WhatsApp Access Token</span>
                  <input
                    type="password"
                    value={config.whatsappAccessToken}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        whatsappAccessToken: e.target.value,
                      })
                    }
                    className={adminInputClass}
                  />
                </label>
              </div>
            </div>

            <button
              type="submit"
              disabled={savingConfig}
              className={adminPrimaryButtonClass}
            >
              {savingConfig ? "Saving..." : "Save Channel Settings"}
            </button>
          </form>
        )}
      </div>
    </AdminShell>
  );
}
