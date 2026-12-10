"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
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
          className="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-5 text-sm shadow-sm"
        >
          <input
            type="text"
            required
            value={key}
            onChange={(e) => setKey(e.target.value)}
            placeholder="Setting Key"
            className="rounded-lg border border-slate-300 bg-slate-50/70 px-3 py-1.5 text-xs focus:border-teal-700 focus:bg-white focus:outline-none font-mono"
          />
          <input
            type="text"
            required
            value={valueStr}
            onChange={(e) => setValueStr(e.target.value)}
            placeholder="Value"
            className="flex-1 rounded-lg border border-slate-300 bg-slate-50/70 px-3 py-1.5 text-xs focus:border-teal-700 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            className="rounded bg-slate-900 px-4 py-2 font-medium text-white"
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
