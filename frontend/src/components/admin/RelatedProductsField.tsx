"use client";

import { useMemo, useState } from "react";
import {
  adminFormLabelClass,
  adminInputClass,
  adminSecondaryButtonClass,
  adminSelectClass,
} from "@/components/admin/formStyles";
import { ApiClientError, productService } from "@/services";
import type { ProductDetail } from "@/types";
import { formatINR } from "@/utils/format";

interface CategoryOption {
  id: string;
  label: string;
}

interface RelatedProductsFieldProps {
  currentProductId?: string;
  products: ProductDetail[];
  categories: CategoryOption[];
  defaultCategoryIds: string[];
  selectedIds: string[];
  onChange: (nextIds: string[]) => void;
  onProductCreated: (product: ProductDetail) => void;
}

function toSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

export function RelatedProductsField({
  currentProductId,
  products,
  categories,
  defaultCategoryIds,
  selectedIds,
  onChange,
  onProductCreated,
}: RelatedProductsFieldProps) {
  const [mode, setMode] = useState<"existing" | "create">("existing");
  const [filterText, setFilterText] = useState("");

  // Quick-create state for adding a custom related product directly
  const [newName, setNewName] = useState("");
  const [newPrice, setNewPrice] = useState("499");
  const [newMrp, setNewMrp] = useState("799");
  const [newCategoryId, setNewCategoryId] = useState("");
  const [newImageUrl, setNewImageUrl] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);
  const [createSuccess, setCreateSuccess] = useState<string | null>(null);

  const candidateProducts = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return products.filter((p) => {
      if (currentProductId && p.id === currentProductId) return false;
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
      );
    });
  }, [products, currentProductId, filterText]);

  const selectedProducts = useMemo(() => {
    const map = new Map(products.map((p) => [p.id, p]));
    return selectedIds
      .map((id) => map.get(id))
      .filter((p): p is ProductDetail => Boolean(p));
  }, [products, selectedIds]);

  function toggleProduct(id: string) {
    if (selectedIds.includes(id)) {
      onChange(selectedIds.filter((item) => item !== id));
    } else {
      onChange([...selectedIds, id]);
    }
  }

  async function handleQuickCreate() {
    setCreateError(null);
    setCreateSuccess(null);

    const trimmedName = newName.trim();
    const effectiveCategoryId =
      newCategoryId || defaultCategoryIds[0] || categories[0]?.id || "";
    const parsedPrice = Number(newPrice);
    const parsedMrp = newMrp.trim() ? Number(newMrp) : null;

    if (!trimmedName) {
      setCreateError("Please enter a product name.");
      return;
    }
    if (!effectiveCategoryId) {
      setCreateError("Please select a category for the new related product.");
      return;
    }
    if (Number.isNaN(parsedPrice) || parsedPrice < 0) {
      setCreateError("Please enter a valid selling price.");
      return;
    }

    const baseSlug = toSlug(trimmedName) || `related-product`;
    const uniqueSlug = `${baseSlug}-${Date.now().toString().slice(-4)}`;

    setCreating(true);
    try {
      const res = await productService.create({
        name: trimmedName,
        slug: uniqueSlug,
        categoryIds: [effectiveCategoryId],
        basePrice: parsedPrice,
        compareAtPrice:
          parsedMrp !== null && !Number.isNaN(parsedMrp) ? parsedMrp : null,
        status: "ACTIVE",
        variants: [
          {
            name: "Standard",
            price: parsedPrice,
            compareAtPrice:
              parsedMrp !== null && !Number.isNaN(parsedMrp) ? parsedMrp : null,
            isDefault: true,
            initialStock: 25,
          },
        ],
        ...(newImageUrl.trim()
          ? {
              images: [
                {
                  url: newImageUrl.trim(),
                  altText: trimmedName,
                  isPrimary: true,
                },
              ],
            }
          : {}),
      });

      if (res.data) {
        onProductCreated(res.data);
        if (!selectedIds.includes(res.data.id)) {
          onChange([...selectedIds, res.data.id]);
        }
        setCreateSuccess(`Created "${res.data.name}" and linked it.`);
        setNewName("");
        setNewPrice("499");
        setNewMrp("799");
        setNewImageUrl("");
        setMode("existing");
      }
    } catch (err) {
      setCreateError(
        err instanceof ApiClientError
          ? err.message
          : "Could not create related product."
      );
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className={`${adminFormLabelClass} mb-0`}>
            Related Products (You May Also Like)
          </p>
          <p className="text-[11px] text-slate-500">
            Pick existing products or create a new related product to show on
            the storefront.
          </p>
        </div>
        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setMode("existing")}
            className={`rounded-md px-3 py-1 font-semibold transition ${
              mode === "existing"
                ? "bg-teal-700 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Select Existing ({selectedIds.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setCreateError(null);
              setCreateSuccess(null);
              setMode("create");
            }}
            className={`rounded-md px-3 py-1 font-semibold transition ${
              mode === "create"
                ? "bg-teal-700 text-white shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            + Create New Product
          </button>
        </div>
      </div>

      {createSuccess && (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800">
          {createSuccess}
        </p>
      )}

      {selectedProducts.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {selectedProducts.map((p) => (
            <span
              key={p.id}
              className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-medium text-teal-900"
            >
              <span className="max-w-[180px] truncate">{p.name}</span>
              <button
                type="button"
                onClick={() => toggleProduct(p.id)}
                className="text-teal-700 hover:text-red-600"
                aria-label={`Remove ${p.name}`}
              >
                ×
              </button>
            </span>
          ))}
        </div>
      )}

      {mode === "existing" ? (
        <div className="space-y-2.5">
          <input
            type="search"
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            placeholder="Search existing products by name or SKU..."
            className={adminInputClass}
          />
          <div className="max-h-56 overflow-y-auto rounded-xl border border-slate-200 bg-white divide-y divide-slate-100">
            {candidateProducts.length === 0 ? (
              <p className="p-4 text-center text-xs text-slate-500">
                No matching products found. Switch to &ldquo;+ Create New
                Product&rdquo; to add one.
              </p>
            ) : (
              candidateProducts.map((product) => {
                const checked = selectedIds.includes(product.id);
                const thumb = product.images[0]?.url;
                return (
                  <label
                    key={product.id}
                    className={`flex cursor-pointer items-center gap-3 px-3 py-2 text-xs transition hover:bg-slate-50 ${
                      checked ? "bg-teal-50/50" : ""
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleProduct(product.id)}
                      className="h-4 w-4 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
                    />
                    {thumb ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={thumb}
                        alt={product.name}
                        className="h-8 w-8 shrink-0 rounded-md border border-slate-200 object-contain bg-white"
                      />
                    ) : (
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-slate-200 bg-slate-50 text-[10px] text-slate-400">
                        IMG
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-slate-800">
                        {product.name}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {product.sku} · {formatINR(product.basePrice)}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        product.status === "ACTIVE"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {product.status}
                    </span>
                  </label>
                );
              })
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-teal-200 bg-white p-4 space-y-3">
          {createError && (
            <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs text-red-700">
              {createError}
            </p>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className={adminFormLabelClass}>
                Related Product Name *
              </label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="e.g. Gold-Plated 6.35mm Stereo Jack Adapter"
                className={adminInputClass}
              />
            </div>
            <div>
              <label className={adminFormLabelClass}>Selling Price (₹) *</label>
              <input
                type="number"
                min={0}
                value={newPrice}
                onChange={(e) => setNewPrice(e.target.value)}
                className={adminInputClass}
              />
            </div>
            <div>
              <label className={adminFormLabelClass}>MRP (₹)</label>
              <input
                type="number"
                min={0}
                value={newMrp}
                onChange={(e) => setNewMrp(e.target.value)}
                className={adminInputClass}
              />
            </div>
            <div>
              <label className={adminFormLabelClass}>Category *</label>
              <select
                value={newCategoryId || defaultCategoryIds[0] || ""}
                onChange={(e) => setNewCategoryId(e.target.value)}
                className={adminSelectClass}
              >
                <option value="">Select category...</option>
                {categories.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className={adminFormLabelClass}>
                Product Image (URL or Upload)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newImageUrl}
                  onChange={(e) => setNewImageUrl(e.target.value)}
                  placeholder="https://..."
                  className={adminInputClass}
                />
                <label className="inline-flex shrink-0 cursor-pointer items-center rounded-lg border border-slate-300 bg-slate-50 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                  {uploadingImage ? "..." : "Upload"}
                  <input
                    type="file"
                    accept="image/*"
                    className="sr-only"
                    disabled={uploadingImage}
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      setUploadingImage(true);
                      setCreateError(null);
                      try {
                        const uploaded = await productService.uploadImage(file);
                        setNewImageUrl(uploaded.url);
                      } catch (err) {
                        setCreateError(
                          err instanceof ApiClientError
                            ? err.message
                            : "Image upload failed"
                        );
                      } finally {
                        setUploadingImage(false);
                      }
                    }}
                  />
                </label>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              disabled={creating || uploadingImage}
              onClick={handleQuickCreate}
              className="rounded-lg bg-teal-700 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-teal-800 disabled:opacity-50"
            >
              {creating ? "Creating..." : "Create & Link Related Product"}
            </button>
            <button
              type="button"
              onClick={() => setMode("existing")}
              className={adminSecondaryButtonClass}
            >
              Back to List
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
