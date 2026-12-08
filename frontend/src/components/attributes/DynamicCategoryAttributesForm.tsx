"use client";

import { useEffect, useState } from "react";
import { attributeService } from "@/services";
import type { CategoryAttribute } from "@/types";

interface DynamicCategoryAttributesFormProps {
  categoryIds: string[];
  values: Record<string, unknown>;
  onChange: (attributeId: string, value: unknown) => void;
}

/**
 * Automatically fetches and renders category-specific attribute inputs
 * whenever the selected product categories change.
 */
export function DynamicCategoryAttributesForm({
  categoryIds,
  values,
  onChange,
}: DynamicCategoryAttributesFormProps) {
  const [attributes, setAttributes] = useState<CategoryAttribute[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (categoryIds.length === 0) {
      setAttributes([]);
      return;
    }
    setLoading(true);
    attributeService
      .getByCategories(categoryIds)
      .then((res) => setAttributes(res.data ?? []))
      .catch(() => setAttributes([]))
      .finally(() => setLoading(false));
  }, [categoryIds]);

  if (categoryIds.length === 0) {
    return (
      <p className="text-xs text-slate-500">
        Select one or more categories to configure category-specific attributes.
      </p>
    );
  }

  if (loading) {
    return (
      <p className="text-xs text-slate-500">Loading category attributes...</p>
    );
  }

  if (attributes.length === 0) {
    return (
      <p className="text-xs text-slate-500">
        No attributes configured for the selected categories.
      </p>
    );
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {attributes.map((attr) => {
        const currentValue = values[attr.id];

        return (
          <div key={attr.id} className="space-y-1 text-sm">
            <label className="block font-medium text-slate-700">
              {attr.name}
              {attr.unit ? ` (${attr.unit})` : ""}
              {attr.isRequired && <span className="ml-1 text-red-500">*</span>}
            </label>

            {attr.inputType === "TEXT" && (
              <input
                type="text"
                required={attr.isRequired}
                value={typeof currentValue === "string" ? currentValue : ""}
                onChange={(e) => onChange(attr.id, e.target.value)}
                className="w-full rounded-md border border-slate-300 px-3 py-2"
              />
            )}

            {(attr.inputType === "NUMBER" ||
              attr.inputType === "MEASUREMENT") && (
              <input
                type="number"
                step="any"
                required={attr.isRequired}
                value={typeof currentValue === "number" ? currentValue : ""}
                onChange={(e) =>
                  onChange(
                    attr.id,
                    e.target.value === "" ? undefined : Number(e.target.value)
                  )
                }
                className="w-full rounded-md border border-slate-300 px-3 py-2"
              />
            )}

            {attr.inputType === "BOOLEAN" && (
              <label className="flex items-center gap-2 pt-1 text-slate-700">
                <input
                  type="checkbox"
                  checked={Boolean(currentValue)}
                  onChange={(e) => onChange(attr.id, e.target.checked)}
                />
                Yes
              </label>
            )}

            {attr.inputType === "SELECT" && (
              <select
                required={attr.isRequired}
                value={typeof currentValue === "string" ? currentValue : ""}
                onChange={(e) => onChange(attr.id, e.target.value || undefined)}
                className="w-full rounded-md border border-slate-300 px-3 py-2"
              >
                <option value="">Select {attr.name}</option>
                {attr.options.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            )}

            {attr.inputType === "MULTI_SELECT" && (
              <div className="flex flex-wrap gap-2 pt-1">
                {attr.options.map((opt) => {
                  const selected = Array.isArray(currentValue)
                    ? currentValue
                    : [];
                  const checked = selected.includes(opt.value);
                  return (
                    <label
                      key={opt.value}
                      className="flex items-center gap-1.5 rounded border border-slate-200 px-2 py-1 text-xs"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={(e) => {
                          const next = e.target.checked
                            ? [...selected, opt.value]
                            : selected.filter((v) => v !== opt.value);
                          onChange(attr.id, next);
                        }}
                      />
                      {opt.label}
                    </label>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
