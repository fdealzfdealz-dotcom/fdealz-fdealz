"use client";

import { useEffect, useState, type FormEvent } from "react";
import {
  adminFormLabelClass,
  adminInputClass,
  adminPrimaryButtonClass,
} from "@/components/admin/formStyles";
import {
  ApiClientError,
  apiRequest,
  settingText,
  storeSettingsService,
} from "@/services";
import type { ApiResponse } from "@/types";

export interface SettingField {
  key: string;
  label: string;
  group: string;
  placeholder?: string;
  hint?: string;
  type?: "text" | "email" | "tel" | "url" | "textarea" | "checkbox";
}

/** Edits named store settings. A blank text field uses the built-in text. */
export function StoreSettingsForm({
  title,
  fields,
}: {
  title: string;
  fields: SettingField[];
}) {
  const [values, setValues] = useState<Record<string, string | boolean>>({});
  const [loaded, setLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<ApiResponse<Array<{ key: string; value: unknown }>>>(
      "/admin/settings"
    )
      .then((res) => {
        const saved = new Map((res.data ?? []).map((s) => [s.key, s.value]));
        setValues(
          Object.fromEntries(
            fields.map(({ key, type }) => [
              key,
              type === "checkbox"
                ? saved.get(key) !== false
                : settingText(saved.get(key)),
            ])
          )
        );
        setLoaded(true);
      })
      .catch((err) =>
        setError(
          err instanceof ApiClientError ? err.message : "Settings didn't load"
        )
      );
  }, [fields]);

  function setValue(key: string, value: string | boolean) {
    setValues((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      for (const { key, group } of fields) {
        await storeSettingsService.save(key, values[key], group);
      }
      setNotice("Settings saved.");
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Settings weren't saved"
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <h2 className="font-semibold">{title}</h2>
      {error && <div className="alert-error">{error}</div>}
      {notice && <div className="alert-success">{notice}</div>}
      <form
        onSubmit={handleSubmit}
        className="grid gap-3 text-sm md:grid-cols-2"
      >
        {fields.map(({ key, label, type = "text", placeholder, hint }) => {
          if (type === "checkbox") {
            return (
              <label
                key={key}
                className="flex items-center gap-2 text-xs text-slate-700 md:col-span-2"
              >
                <input
                  type="checkbox"
                  checked={values[key] === true}
                  onChange={(e) => setValue(key, e.target.checked)}
                />
                {label}
              </label>
            );
          }
          const shared = {
            id: key,
            value: String(values[key] ?? ""),
            placeholder,
            className: adminInputClass,
          };
          return (
            <div
              key={key}
              className={type === "textarea" ? "md:col-span-2" : undefined}
            >
              <label htmlFor={key} className={adminFormLabelClass}>
                {label}
              </label>
              {type === "textarea" ? (
                <textarea
                  rows={2}
                  {...shared}
                  onChange={(e) => setValue(key, e.target.value)}
                />
              ) : (
                <input
                  type={type}
                  {...shared}
                  onChange={(e) => setValue(key, e.target.value)}
                />
              )}
              {hint && (
                <p className="mt-1 text-[11px] text-slate-500">{hint}</p>
              )}
            </div>
          );
        })}
        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={!loaded || saving}
            className={adminPrimaryButtonClass}
          >
            {saving ? "Saving..." : "Save Settings"}
          </button>
        </div>
      </form>
    </section>
  );
}
