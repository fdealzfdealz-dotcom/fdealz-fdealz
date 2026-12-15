"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { EyeIcon, PencilIcon, TrashIcon } from "@/components/admin/AdminActionIcons";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  adminFormCardClass,
  adminFormLabelClass,
  adminInputClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
  adminSelectClass,
} from "@/components/admin/formStyles";
import { ApiClientError, attributeService, categoryService } from "@/services";
import type {
  AttributeInputType,
  AttributePayload,
  CategoryAttribute,
  CategoryTreeNode,
} from "@/types";

function flattenCategories(
  nodes: CategoryTreeNode[],
  depth = 0
): Array<{ id: string; label: string }> {
  const result: Array<{ id: string; label: string }> = [];
  for (const node of nodes) {
    result.push({
      id: node.id,
      label: `${"— ".repeat(depth)}${node.name}`,
    });
    if (node.children.length > 0) {
      result.push(...flattenCategories(node.children, depth + 1));
    }
  }
  return result;
}

export default function AdminAttributesPage() {
  const [attributes, setAttributes] = useState<CategoryAttribute[]>([]);
  const [categories, setCategories] = useState<Array<{ id: string; label: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<CategoryAttribute | null>(null);
  const [viewingAttr, setViewingAttr] = useState<CategoryAttribute | null>(null);

  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [inputType, setInputType] = useState<AttributeInputType>("TEXT");
  const [unit, setUnit] = useState("");
  const [isRequired, setIsRequired] = useState(false);
  const [isFilterable, setIsFilterable] = useState(true);
  const [isComparable, setIsComparable] = useState(true);
  const [sortOrder, setSortOrder] = useState(0);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [optionsText, setOptionsText] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [attrRes, catRes] = await Promise.all([
        attributeService.listAdmin(),
        categoryService.getAdminTree(),
      ]);
      setAttributes(attrRes.data?.items ?? []);
      setCategories(flattenCategories(catRes.data ?? []));
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to load attributes"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  function openCreate() {
    setEditing(null);
    setName("");
    setCode("");
    setInputType("TEXT");
    setUnit("");
    setIsRequired(false);
    setIsFilterable(true);
    setIsComparable(true);
    setSortOrder(0);
    setSelectedCategoryIds([]);
    setOptionsText("");
    setShowForm(true);
  }

  function openSample() {
    setEditing(null);
    setViewingAttr(null);
    setName("Voltage Rating");
    setCode("voltage_rating");
    setInputType("SELECT");
    setUnit("V");
    setIsRequired(false);
    setIsFilterable(true);
    setIsComparable(true);
    setSortOrder(1);
    setSelectedCategoryIds(categories.slice(0, 1).map((c) => c.id));
    setOptionsText("2.7V, 5.5V, 16V, 25V, 50V");
    setShowForm(true);
  }

  function openEdit(attr: CategoryAttribute) {
    setEditing(attr);
    setName(attr.name);
    setCode(attr.code);
    setInputType(attr.inputType);
    setUnit(attr.unit ?? "");
    setIsRequired(attr.isRequired);
    setIsFilterable(attr.isFilterable);
    setIsComparable(attr.isComparable);
    setSortOrder(attr.sortOrder);
    setSelectedCategoryIds(attr.categories.map((c) => c.categoryId));
    setOptionsText(attr.options.map((o) => o.label).join(", "));
    setShowForm(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const parsedOptions = optionsText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean)
      .map((label, idx) => ({
        label,
        value: label.toLowerCase().replace(/[^a-z0-9]+/g, "_"),
        sortOrder: idx,
      }));

    const payload: AttributePayload = {
      name: name.trim(),
      code: code.trim(),
      inputType,
      unit: unit.trim() || null,
      isRequired,
      isFilterable,
      isComparable,
      sortOrder: Number(sortOrder) || 0,
      categoryIds: selectedCategoryIds,
      ...(inputType === "SELECT" || inputType === "MULTI_SELECT"
        ? { options: parsedOptions }
        : {}),
    };

    try {
      if (editing) {
        await attributeService.update(editing.id, payload);
      } else {
        await attributeService.create(payload);
      }
      setShowForm(false);
      await loadData();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Save failed");
    }
  }

  return (
    <AdminShell title="Attributes & Specs">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Dynamic Product Attributes
            </h2>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openSample}
              className="rounded-lg border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-800 transition hover:bg-teal-100"
            >
              Load Sample Attribute
            </button>
            <button
              type="button"
              onClick={openCreate}
              className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white transition hover:bg-teal-800"
            >
              + Add Attribute
            </button>
          </div>
        </div>

        {error && (
          <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {showForm && (
          <form
            onSubmit={handleSubmit}
            className={adminFormCardClass}
          >
            <h2 className="text-base font-semibold text-slate-900">
              {editing ? "Edit Attribute" : "Create Attribute"}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={adminFormLabelClass}>Attribute Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Output Power"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!editing) {
                      setCode(
                        e.target.value
                          .toLowerCase()
                          .trim()
                          .replace(/[^a-z0-9]+/g, "_")
                          .replace(/^_+|_+$/g, "")
                      );
                    }
                  }}
                  className={adminInputClass}
                />
              </div>
              <div>
                <label className={adminFormLabelClass}>Attribute Code *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. output_power"
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  className={`${adminInputClass} font-mono`}
                />
              </div>
              <div>
                <label className={adminFormLabelClass}>Input Type</label>
                <select
                  value={inputType}
                  onChange={(e) =>
                    setInputType(e.target.value as AttributeInputType)
                  }
                  className={adminSelectClass}
                >
                  <option value="TEXT">Text</option>
                  <option value="NUMBER">Number</option>
                  <option value="BOOLEAN">Boolean</option>
                  <option value="SELECT">Dropdown (Select)</option>
                  <option value="MULTI_SELECT">Multi-select</option>
                  <option value="MEASUREMENT">Measurement Value</option>
                </select>
              </div>
              <div>
                <label className={adminFormLabelClass}>Unit</label>
                <input
                  type="text"
                  placeholder="e.g. W, m, Ohm, Hz"
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  className={adminInputClass}
                />
              </div>
            </div>

            {(inputType === "SELECT" || inputType === "MULTI_SELECT") && (
              <div>
                <label className={adminFormLabelClass}>
                  Options (Comma-Separated)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Bluetooth, AUX, Optical"
                  value={optionsText}
                  onChange={(e) => setOptionsText(e.target.value)}
                  className={adminInputClass}
                />
              </div>
            )}

            <div>
              <p className={adminFormLabelClass}>
                Applicable Categories
              </p>
              <div className="grid max-h-40 gap-1.5 overflow-y-auto rounded-lg border border-slate-200 bg-slate-50/50 p-3 sm:grid-cols-2">
                {categories.map((cat) => (
                  <label key={cat.id} className="flex items-center gap-2 text-xs text-slate-700">
                    <input
                      type="checkbox"
                      checked={selectedCategoryIds.includes(cat.id)}
                      onChange={(e) => {
                        setSelectedCategoryIds((prev) =>
                          e.target.checked
                            ? [...prev, cat.id]
                            : prev.filter((id) => id !== cat.id)
                        );
                      }}
                    />
                    {cat.label}
                  </label>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-5 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-2 text-xs text-slate-700">
              <label className="flex items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={isRequired}
                  onChange={(e) => setIsRequired(e.target.checked)}
                />
                Required
              </label>
              <label className="flex items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={isFilterable}
                  onChange={(e) => setIsFilterable(e.target.checked)}
                />
                Filterable
              </label>
              <label className="flex items-center gap-2 font-medium">
                <input
                  type="checkbox"
                  checked={isComparable}
                  onChange={(e) => setIsComparable(e.target.checked)}
                />
                Comparable
              </label>
              <label className="flex items-center gap-2 font-medium">
                Display Order
                <input
                  type="number"
                  min={0}
                  value={sortOrder}
                  onChange={(e) => setSortOrder(Number(e.target.value))}
                  className="w-20 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs focus:border-teal-600 focus:outline-none"
                />
              </label>
            </div>

            <div className="flex gap-2">
              <button
                type="submit"
                className={adminPrimaryButtonClass}
              >
                Save Attribute
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className={adminSecondaryButtonClass}
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {viewingAttr && (
          <div className="rounded-xl border border-teal-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                  Attribute Details
                </p>
                <h3 className="text-base font-bold text-slate-900">
                  {viewingAttr.name}
                </h3>
                <p className="font-mono text-xs text-slate-500">
                  Code: {viewingAttr.code} · Type: {viewingAttr.inputType}
                  {viewingAttr.unit ? ` (${viewingAttr.unit})` : ""}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingAttr(null)}
                className="rounded-md border border-slate-200 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
              >
                Close
              </button>
            </div>
            <div className="mt-4 grid gap-4 text-xs sm:grid-cols-4">
              <div>
                <p className="font-semibold text-slate-500">Filterable</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {viewingAttr.isFilterable ? "Yes" : "No"}
                </p>
              </div>
              <div>
                <p className="font-semibold text-slate-500">Comparable</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {viewingAttr.isComparable ? "Yes" : "No"}
                </p>
              </div>
              <div>
                <p className="font-semibold text-slate-500">Required</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {viewingAttr.isRequired ? "Yes" : "No"}
                </p>
              </div>
              <div>
                <p className="font-semibold text-slate-500">Categories</p>
                <p className="mt-0.5 text-slate-900">
                  {viewingAttr.categories.map((c) => c.category.name).join(", ") || "None"}
                </p>
              </div>
            </div>
            {viewingAttr.options.length > 0 && (
              <p className="mt-3 text-xs text-slate-600">
                Options: {viewingAttr.options.map((o) => o.label).join(", ")}
              </p>
            )}
          </div>
        )}

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          {loading ? (
            <p className="p-5 text-sm text-slate-500">Loading attributes...</p>
          ) : attributes.length === 0 ? (
            <p className="p-5 text-sm text-slate-500">No attributes configured.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="p-3.5">Attribute</th>
                  <th className="p-3.5">Type</th>
                  <th className="p-3.5">Assigned Categories</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {attributes.map((attr) => (
                  <tr key={attr.id} className="hover:bg-slate-50/70">
                    <td className="p-3.5 font-semibold text-slate-900">
                      {attr.name}
                    </td>
                    <td className="p-3.5">
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs text-slate-600">
                        {attr.inputType}
                        {attr.unit ? ` (${attr.unit})` : ""}
                      </span>
                    </td>
                    <td className="p-3.5 text-xs text-slate-600">
                      {attr.categories.map((c) => c.category.name).join(", ") ||
                        "None"}
                    </td>
                    <td className="p-3.5">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewingAttr(attr)}
                          aria-label="View Attribute Details"
                          title="View Attribute Details"
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-teal-200 bg-teal-50 text-teal-800 transition hover:bg-teal-100"
                        >
                          <EyeIcon />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(attr)}
                          aria-label="Edit Attribute"
                          title="Edit Attribute"
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition hover:bg-slate-100"
                        >
                          <PencilIcon />
                        </button>
                        <button
                          type="button"
                          onClick={async () => {
                            if (!window.confirm(`Delete attribute "${attr.name}"?`)) return;
                            try {
                              await attributeService.remove(attr.id);
                              await loadData();
                            } catch (err) {
                              setError(
                                err instanceof ApiClientError ? err.message : "Delete failed"
                              );
                            }
                          }}
                          aria-label="Delete Attribute"
                          title="Delete Attribute"
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-red-50/70 text-red-600 transition hover:bg-red-100"
                        >
                          <TrashIcon />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
