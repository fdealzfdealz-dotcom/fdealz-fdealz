"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  adminFormCardClass,
  adminFormLabelClass,
  adminInputClass,
  adminPrimaryButtonClass,
} from "@/components/admin/formStyles";
import { apiRequest } from "@/services";
import type { ApiResponse } from "@/types";

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<Array<{ id: string; key: string; value: unknown }>>([]);
  const [key, setKey] = useState("store_name");
  const [valueStr, setValueStr] = useState("");
  const [savedMsg, setSavedMsg] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<ApiResponse<typeof settings>>("/admin/settings")
      .then((res) => setSettings(res.data ?? []))
      .catch(() => setSettings([]));
  }, []);

  async function handleSave(e: FormEvent) {
    e.preventDefault();
    setSavedMsg(null);
    await apiRequest("/admin/settings", {
      method: "PUT",
      body: JSON.stringify({ key, value: { value: valueStr }, group: "general" }),
    });
    setSavedMsg(`Saved setting "${key}".`);
    const res = await apiRequest<ApiResponse<typeof settings>>("/admin/settings");
    setSettings(res.data ?? []);
  }

  return (
    <AdminShell title="Store Settings">
      <div className="space-y-5">
        <form
          onSubmit={handleSave}
          className={`${adminFormCardClass} grid items-end gap-3 sm:grid-cols-3`}
        >
          <div>
            <label className={adminFormLabelClass}>Setting Key *</label>
            <input
              type="text"
              required
              value={key}
              onChange={(e) => setKey(e.target.value)}
              placeholder="e.g. store_name"
              className={`${adminInputClass} font-mono`}
            />
          </div>
          <div>
            <label className={adminFormLabelClass}>Setting Value *</label>
            <input
              type="text"
              required
              value={valueStr}
              onChange={(e) => setValueStr(e.target.value)}
              placeholder="Enter value"
              className={adminInputClass}
            />
          </div>
          <button
            type="submit"
            className={adminPrimaryButtonClass}
          >
            Save Setting
          </button>
        </form>

        {savedMsg && (
          <div className="rounded bg-emerald-50 p-3 text-sm text-emerald-700">
            {savedMsg}
          </div>
        )}

        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-5 text-xs shadow-sm">
          {settings.map((s) => (
            <div
              key={s.id}
              className="flex justify-between rounded border border-slate-100 p-3"
            >
              <span className="font-mono font-semibold">{s.key}</span>
              <span className="font-mono text-slate-600">
                {JSON.stringify(s.value)}
              </span>
            </div>
          ))}
        </div>
      </div>
    </AdminShell>
  );
}
