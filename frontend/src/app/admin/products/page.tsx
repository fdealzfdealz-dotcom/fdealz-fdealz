"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Container } from "@/components";
import { DynamicCategoryAttributesForm } from "@/components/attributes/DynamicCategoryAttributesForm";
import {
  ApiClientError,
  brandService,
  categoryService,
  productService,
} from "@/services";
import type {
  Brand,
  CategoryTreeNode,
  CreateProductPayload,
  ProductDetail,
  ProductStatus,
} from "@/types";

function flattenCategories(
  nodes: CategoryTreeNode[],
  depth = 0
): Array<{ id: string; label: string }> {
  const result: Array<{ id: string; label: string }> = [];
  for (const node of nodes) {
    result.push({ id: node.id, label: `${"— ".repeat(depth)}${node.name}` });
    if (node.children.length > 0) {
      result.push(...flattenCategories(node.children, depth + 1));
    }
  }
  return result;
}

export default function AdminProductsPage() {
  const [products, setProducts] = useState<ProductDetail[]>([]);
  const [brands, setBrands] = useState<Brand[]>([]);
  const [categories, setCategories] = useState<Array<{ id: string; label: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("");
  const [showCreate, setShowCreate] = useState(false);

  // Create form state
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [sku, setSku] = useState("");
  const [modelNumber, setModelNumber] = useState("");
  const [partNumber, setPartNumber] = useState("");
  const [brandId, setBrandId] = useState("");
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<string[]>([]);
  const [attributeValues, setAttributeValues] = useState<Record<string, unknown>>({});
  const [basePrice, setBasePrice] = useState("499");
  const [compareAtPrice, setCompareAtPrice] = useState("699");
  const [taxRate, setTaxRate] = useState("18");
  const [hsnCode, setHsnCode] = useState("");
  const [description, setDescription] = useState("");
  const [variantName, setVariantName] = useState("Standard");
  const [variantSku, setVariantSku] = useState("");
  const [initialStock, setInitialStock] = useState("25");
  const [imageUrl, setImageUrl] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [prodRes, brandRes, catRes] = await Promise.all([
        productService.listAdmin({
          search: search || undefined,
          status: (statusFilter || undefined) as ProductStatus | undefined,
        }),
        brandService.listAdmin(),
        categoryService.getAdminTree(),
      ]);
      setProducts(prodRes.data?.items ?? []);
      setBrands(brandRes.data?.items ?? []);
      setCategories(flattenCategories(catRes.data ?? []));
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Failed to load products"
      );
    } finally {
      setLoading(false);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);

    const payload: CreateProductPayload = {
      name: name.trim(),
      slug: slug.trim(),
      sku: sku.trim(),
      modelNumber: modelNumber.trim() || null,
      partNumber: partNumber.trim() || null,
      brandId: brandId || null,
      categoryIds: selectedCategoryIds,
      basePrice: Number(basePrice),
      compareAtPrice: compareAtPrice ? Number(compareAtPrice) : null,
      taxRate: Number(taxRate) || 0,
      hsnCode: hsnCode.trim() || null,
      description: description.trim() || null,
      status: "ACTIVE",
      variants: [
        {
          sku: (variantSku || `${sku}-V1`).trim(),
          name: variantName.trim() || "Standard",
          price: Number(basePrice),
          initialStock: Number(initialStock) || 0,
        },
      ],
      ...(imageUrl.trim() ? { images: [{ url: imageUrl.trim(), isPrimary: true }] } : {}),
      attributeValues: Object.entries(attributeValues)
        .filter(([, val]) => val !== undefined)
        .map(([attributeId, value]) => ({ attributeId, value })),
    };

    try {
      await productService.create(payload);
      setShowCreate(false);
      await loadAll();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Failed to create product"
      );
    }
  }

  async function handleStatusChange(id: string, status: ProductStatus) {
    setError(null);
    try {
      await productService.updateStatus(id, status);
      await loadAll();
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Status update failed"
      );
    }
  }

  async function handleBulkExport() {
    try {
      const res = await productService.bulkExport();
      const blob = new Blob([JSON.stringify(res.data ?? [], null, 2)], {
        type: "application/json",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "products-export.json";
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Bulk export failed"
      );
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6">
      <Container className="max-w-6xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <Link href="/admin" className="text-xs text-slate-500 hover:underline">
              ← Back to Admin Portal
            </Link>
            <h1 className="mt-1 text-xl font-bold text-slate-900">
              Product Management
            </h1>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={handleBulkExport}
              className="rounded-md border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
            >
              Bulk Export JSON
            </button>
            <button
              type="button"
              onClick={() => setShowCreate((prev) => !prev)}
              className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
            >
              {showCreate ? "Close Form" : "+ Add Product"}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <input
            type="search"
            placeholder="Search by name, SKU, model, or part number..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="min-w-[240px] flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-md border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="">All Statuses</option>
            <option value="ACTIVE">Published (Active)</option>
            <option value="DRAFT">Draft</option>
            <option value="ARCHIVED">Archived</option>
          </select>
        </div>

        {error && (
          <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {showCreate && (
          <form
            onSubmit={handleCreate}
            className="space-y-4 rounded-xl border border-slate-200 bg-white p-6 text-sm shadow-sm"
          >
            <h2 className="text-base font-semibold text-slate-900">
              Create Product
            </h2>
            <div className="grid gap-3 sm:grid-cols-3">
              <input
                type="text"
                required
                placeholder="Product Name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setSlug(
                    e.target.value
                      .toLowerCase()
                      .trim()
                      .replace(/[^a-z0-9]+/g, "-")
                      .replace(/^-+|-+$/g, "")
                  );
                }}
                className="rounded-md border border-slate-300 px-3 py-2"
              />
              <input
                type="text"
                required
                placeholder="product-slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="rounded-md border border-slate-300 px-3 py-2 font-mono"
              />
              <input
                type="text"
                required
                placeholder="SKU (e.g. ELEC-001)"
                value={sku}
                onChange={(e) => setSku(e.target.value)}
                className="rounded-md border border-slate-300 px-3 py-2 font-mono"
              />
              <input
                type="text"
                placeholder="Model Number"
                value={modelNumber}
                onChange={(e) => setModelNumber(e.target.value)}
                className="rounded-md border border-slate-300 px-3 py-2"
              />
              <input
                type="text"
                placeholder="Part Number"
                value={partNumber}
                onChange={(e) => setPartNumber(e.target.value)}
                className="rounded-md border border-slate-300 px-3 py-2"
              />
              <select
                value={brandId}
                onChange={(e) => setBrandId(e.target.value)}
                className="rounded-md border border-slate-300 px-3 py-2"
              >
                <option value="">Select Brand</option>
                {brands.map((b) => (
                  <option key={b.id} value={b.id}>
                    {b.name}
                  </option>
                ))}
              </select>
              <input
                type="number"
                required
                step="0.01"
                placeholder="Selling Price"
                value={basePrice}
                onChange={(e) => setBasePrice(e.target.value)}
                className="rounded-md border border-slate-300 px-3 py-2"
              />
              <input
                type="number"
                step="0.01"
                placeholder="MRP"
                value={compareAtPrice}
                onChange={(e) => setCompareAtPrice(e.target.value)}
                className="rounded-md border border-slate-300 px-3 py-2"
              />
              <input
                type="text"
                placeholder="HSN Code"
                value={hsnCode}
                onChange={(e) => setHsnCode(e.target.value)}
                className="rounded-md border border-slate-300 px-3 py-2"
              />
              <input
                type="number"
                step="0.01"
                placeholder="GST %"
                value={taxRate}
                onChange={(e) => setTaxRate(e.target.value)}
                className="rounded-md border border-slate-300 px-3 py-2"
              />
              <input
                type="text"
                placeholder="Default Variant Name"
                value={variantName}
                onChange={(e) => setVariantName(e.target.value)}
                className="rounded-md border border-slate-300 px-3 py-2"
              />
              <input
                type="text"
                placeholder="Variant SKU"
                value={variantSku}
                onChange={(e) => setVariantSku(e.target.value)}
                className="rounded-md border border-slate-300 px-3 py-2 font-mono"
              />
              <input
                type="number"
                min={0}
                placeholder="Initial Stock"
                value={initialStock}
                onChange={(e) => setInitialStock(e.target.value)}
                className="rounded-md border border-slate-300 px-3 py-2"
              />
              <input
                type="url"
                placeholder="Primary Image URL"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="rounded-md border border-slate-300 px-3 py-2 sm:col-span-2"
              />
            </div>

            <textarea
              rows={2}
              placeholder="Product Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2"
            />

            <div>
              <p className="mb-1.5 font-medium text-slate-700">
                Categories (Multi-select)
              </p>
              <div className="grid max-h-36 gap-1.5 overflow-y-auto rounded-md border border-slate-200 p-3 sm:grid-cols-3">
                {categories.map((cat) => (
                  <label key={cat.id} className="flex items-center gap-2 text-xs">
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

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                Category-Specific Attributes
              </p>
              <DynamicCategoryAttributesForm
                categoryIds={selectedCategoryIds}
                values={attributeValues}
                onChange={(attrId, val) =>
                  setAttributeValues((prev) => ({ ...prev, [attrId]: val }))
                }
              />
            </div>

            <button
              type="submit"
              className="rounded-md bg-slate-900 px-4 py-2 font-medium text-white hover:bg-slate-800"
            >
              Create Product
            </button>
          </form>
        )}

        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          {loading ? (
            <p className="text-sm text-slate-500">Loading products...</p>
          ) : products.length === 0 ? (
            <p className="text-sm text-slate-500">No products found.</p>
          ) : (
            products.map((product) => (
              <div
                key={product.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-slate-200 px-4 py-3 text-sm"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-slate-900">
                      {product.name}
                    </span>
                    <span className="font-mono text-xs text-slate-500">
                      {product.sku}
                    </span>
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-700">
                      {product.status}
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-500">
                    ₹{product.basePrice} · {product.variants.length} variant(s)
                  </p>
                </div>

                <div className="flex gap-1.5">
                  {product.status !== "ACTIVE" && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(product.id, "ACTIVE")}
                      className="rounded border border-emerald-200 px-2.5 py-1 text-xs text-emerald-700"
                    >
                      Publish
                    </button>
                  )}
                  {product.status === "ACTIVE" && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(product.id, "DRAFT")}
                      className="rounded border border-slate-200 px-2.5 py-1 text-xs text-slate-700"
                    >
                      Unpublish
                    </button>
                  )}
                  {product.status !== "ARCHIVED" && (
                    <button
                      type="button"
                      onClick={() => handleStatusChange(product.id, "ARCHIVED")}
                      className="rounded border border-amber-200 px-2.5 py-1 text-xs text-amber-700"
                    >
                      Archive
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </Container>
    </main>
  );
}
