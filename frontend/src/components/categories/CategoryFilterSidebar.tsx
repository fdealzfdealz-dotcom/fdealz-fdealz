"use client";

import { useEffect, useState } from "react";
import { attributeService } from "@/services";
import type { CategoryAttribute } from "@/types";

interface CategoryFilterSidebarProps {
  slug: string;
  selectedFilters: Record<string, string[]>;
  onFilterChange: (code: string, value: string, checked: boolean) => void;
}

/**
 * Customer filter sidebar driven by the category's configured filterable attributes.
 */
export function CategoryFilterSidebar({
  slug,
  selectedFilters,
  onFilterChange,
}: CategoryFilterSidebarProps) {
  const [filters, setFilters] = useState<CategoryAttribute[]>([]);

  useEffect(() => {
    if (!slug) return;
    attributeService
      .getCustomerFiltersBySlug(slug)
      .then((res) => setFilters(res.data?.filters ?? []))
      .catch(() => setFilters([]));
  }, [slug]);

  if (filters.length === 0) {
    return null;
  }

  return (
    <div className="card p-4">
      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
        Filter Specifications
      </h2>
      <div className="mt-3 space-y-4">
        {filters.map((attr) => (
          <div
            key={attr.id}
            className="border-t border-slate-100 pt-3 first:border-0 first:pt-0"
          >
            <p className="text-xs font-semibold text-slate-800">
              {attr.name}
              {attr.unit ? ` (${attr.unit})` : ""}
            </p>
            {attr.options.length > 0 ? (
              <div className="mt-2 space-y-1.5">
                {attr.options.map((opt) => {
                  const checked = (selectedFilters[attr.code] ?? []).includes(
                    opt.value
                  );
                  return (
                    <label
                      key={opt.value}
                      className="flex items-center gap-2 text-xs text-slate-700"
                    >
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-teal-700"
                        checked={checked}
                        onChange={(e) =>
                          onFilterChange(attr.code, opt.value, e.target.checked)
                        }
                      />
                      {opt.label}
                    </label>
                  );
                })}
              </div>
            ) : attr.inputType === "BOOLEAN" ? (
              <label className="mt-2 flex items-center gap-2 text-xs text-slate-700">
                <input
                  type="checkbox"
                  className="h-4 w-4 accent-teal-700"
                  checked={(selectedFilters[attr.code] ?? []).includes("true")}
                  onChange={(e) =>
                    onFilterChange(attr.code, "true", e.target.checked)
                  }
                />
                Yes
              </label>
            ) : (
              <p className="mt-1 text-[11px] text-slate-400">
                {attr.inputType.toLowerCase()} filter
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
