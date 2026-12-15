"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  EyeIcon,
  PencilIcon,
  TrashIcon,
} from "@/components/admin/AdminActionIcons";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  adminFormCardClass,
  adminFormLabelClass,
  adminInputClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/formStyles";
import { ApiClientError, brandService, productService } from "@/services";
import type { Brand, BrandPayload } from "@/types";

function toSlug(val: string): string {
  return val
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function AdminBrandsPage() {
  const [brands, setBrands] = useState<Brand[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Brand | null>(null);
  const [viewingBrand, setViewingBrand] = useState<Brand | null>(null);
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");

  const loadBrands = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await brandService.listAdmin({
        search: search || undefined,
        limit: 100,
      });
      setBrands(res.data?.items ?? []);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Failed to load brands"
      );
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    void loadBrands();
  }, [loadBrands]);

  function openCreate() {
    setEditing(null);
    setName("");
    setSlug("");
    setLogoUrl("");
    setDescription("");
    setIsActive(true);
    setMetaTitle("");
    setMetaDescription("");
    setShowForm(true);
  }

  function openEdit(brand: Brand) {
    setEditing(brand);
    setName(brand.name);
    setSlug(brand.slug);
    setLogoUrl(brand.logoUrl ?? "");
    setDescription(brand.description ?? "");
    setIsActive(brand.isActive);
    setMetaTitle(brand.metaTitle ?? "");
    setMetaDescription(brand.metaDescription ?? "");
    setShowForm(true);
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const payload: BrandPayload = {
      name: name.trim(),
      slug: slug.trim(),
      logoUrl: logoUrl.trim() || null,
      description: description.trim() || null,
      isActive,
      metaTitle: metaTitle.trim() || null,
      metaDescription: metaDescription.trim() || null,
    };

    try {
      if (editing) {
        await brandService.update(editing.id, payload);
      } else {
        await brandService.create(payload);
      }
      setShowForm(false);
      await loadBrands();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Save failed");
    }
  }

  async function handleDelete(brand: Brand) {
    if (!window.confirm(`Delete brand "${brand.name}"?`)) return;
    setError(null);
    try {
      await brandService.remove(brand.id);
      await loadBrands();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Delete failed");
    }
  }

  return (
    <AdminShell
      title="Brand Management"
      searchValue={search}
      onSearchChange={setSearch}
      searchPlaceholder="Search brands..."
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Catalog Brands
            </h2>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            + Add Brand
          </button>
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
              {editing ? "Edit Brand" : "New Brand"}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <label className={adminFormLabelClass}>Brand Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Havells"
                  value={name}
                  onChange={(e) => {
                    setName(e.target.value);
                    if (!editing) setSlug(toSlug(e.target.value));
                  }}
                  className={adminInputClass}
                />
              </div>
              <div>
                <label className={adminFormLabelClass}>Brand Slug *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. havells"
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  className={`${adminInputClass} font-mono`}
                />
              </div>
              <div>
                <label className={adminFormLabelClass}>Logo URL</label>
                <div className="flex items-center gap-2">
                  {logoUrl.trim() ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={logoUrl.trim()}
                      alt={name || "Brand logo preview"}
                      className="h-11 w-11 flex-shrink-0 rounded-xl border border-slate-200 bg-slate-50 object-contain p-1"
                    />
                  ) : (
                    <div className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-[10px] font-medium text-slate-400">
                      Logo
                    </div>
                  )}
                  <input
                    type="text"
                    placeholder="https://..."
                    value={logoUrl}
                    onChange={(e) => setLogoUrl(e.target.value)}
                    className={`${adminInputClass} flex-1`}
                  />
                  <label className="cursor-pointer rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 transition hover:bg-teal-100">
                    {uploadingLogo ? "Uploading..." : "Upload"}
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      disabled={uploadingLogo}
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (!file) return;
                        setError(null);
                        setUploadingLogo(true);
                        try {
                          const uploaded = await productService.uploadImage(file);
                          setLogoUrl(uploaded.url);
                        } catch (err) {
                          setError(
                            err instanceof ApiClientError
                              ? err.message
                              : "Logo upload failed"
                          );
                        } finally {
                          setUploadingLogo(false);
                        }
                      }}
                    />
                  </label>
                </div>
              </div>
              <div>
                <label className={adminFormLabelClass}>SEO Title</label>
                <input
                  type="text"
                  placeholder="Search engine title"
                  value={metaTitle}
                  onChange={(e) => setMetaTitle(e.target.value)}
                  className={adminInputClass}
                />
              </div>
            </div>
            <div>
              <label className={adminFormLabelClass}>Brand Description</label>
              <textarea
                rows={2}
                placeholder="Short description about the brand"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className={adminInputClass}
              />
            </div>
            <div>
              <label className={adminFormLabelClass}>SEO Description</label>
              <textarea
                rows={2}
                placeholder="Meta description for search engines"
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
                className={adminInputClass}
              />
            </div>
            <label className="inline-flex items-center gap-2 rounded-lg border border-slate-100 bg-slate-50/70 px-3 py-1.5 text-xs font-medium text-slate-700">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
              />
              Active
            </label>
            <div className="flex gap-2">
              <button
                type="submit"
                className={adminPrimaryButtonClass}
              >
                Save Brand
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

        {viewingBrand && (
          <div className="rounded-xl border border-teal-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                {viewingBrand.logoUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={viewingBrand.logoUrl}
                    alt={viewingBrand.name}
                    className="h-12 w-12 flex-shrink-0 rounded-xl border border-slate-200 bg-slate-50 object-contain p-1"
                  />
                ) : (
                  <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl bg-teal-50 text-base font-bold text-teal-800">
                    {viewingBrand.name.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                    Brand Details
                  </p>
                  <h3 className="text-base font-bold text-slate-900">
                    {viewingBrand.name}
                  </h3>
                  <p className="font-mono text-xs text-slate-500">
                    /{viewingBrand.slug}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setViewingBrand(null);
                    openEdit(viewingBrand);
                  }}
                  className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Edit
                </button>
                <Link
                  href={`/products?brandSlug=${encodeURIComponent(viewingBrand.slug)}`}
                  target="_blank"
                  className="rounded-md border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100"
                >
                  Open on Storefront ↗
                </Link>
                <button
                  type="button"
                  onClick={() => setViewingBrand(null)}
                  className="rounded-md border border-slate-200 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
                >
                  Close
                </button>
              </div>
            </div>
            <div className="mt-4 grid gap-3 text-xs sm:grid-cols-3">
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Brand ID</p>
                <p className="mt-0.5 truncate font-mono text-slate-700" title={viewingBrand.id}>
                  {viewingBrand.id}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">URL Slug</p>
                <p className="mt-0.5 font-mono text-slate-900">
                  {viewingBrand.slug}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Status</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {viewingBrand.isActive ? "Active" : "Inactive"}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Website</p>
                <p className="mt-0.5 text-slate-900">
                  {viewingBrand.websiteUrl || "—"}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">SEO Title</p>
                <p className="mt-0.5 text-slate-900">
                  {viewingBrand.metaTitle || "—"}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">SEO Keywords</p>
                <p className="mt-0.5 text-slate-900">
                  {viewingBrand.metaKeywords || "—"}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5 sm:col-span-2">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">SEO Description</p>
                <p className="mt-0.5 text-slate-900">
                  {viewingBrand.metaDescription || "—"}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Logo URL</p>
                <p className="mt-0.5 truncate font-mono text-slate-700" title={viewingBrand.logoUrl ?? ""}>
                  {viewingBrand.logoUrl || "—"}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Created At</p>
                <p className="mt-0.5 text-slate-700">
                  {new Date(viewingBrand.createdAt).toLocaleString()}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Updated At</p>
                <p className="mt-0.5 text-slate-700">
                  {new Date(viewingBrand.updatedAt).toLocaleString()}
                </p>
              </div>
            </div>
            <div className="mt-3 rounded-lg border border-slate-100 bg-slate-50/70 p-2.5 text-xs">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Description</p>
              <p className="mt-0.5 text-slate-700">
                {viewingBrand.description || "—"}
              </p>
            </div>
          </div>
        )}

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          {loading ? (
            <p className="p-5 text-sm text-slate-500">Loading brands...</p>
          ) : brands.length === 0 ? (
            <p className="p-5 text-sm text-slate-500">No brands found.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="p-3.5">Brand</th>
                  <th className="p-3.5">Slug</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {brands.map((brand) => (
                  <tr key={brand.id} className="hover:bg-slate-50/70">
                    <td className="p-3.5">
                      <div className="flex items-center gap-3">
                        {brand.logoUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={brand.logoUrl}
                            alt={brand.name}
                            className="h-8 w-8 flex-shrink-0 rounded-lg border border-slate-200 bg-slate-50 object-contain p-0.5"
                          />
                        ) : (
                          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-lg bg-teal-50 text-xs font-bold text-teal-800">
                            {brand.name.slice(0, 1).toUpperCase()}
                          </div>
                        )}
                        <span className="font-semibold text-slate-900">
                          {brand.name}
                        </span>
                      </div>
                    </td>
                    <td className="p-3.5 font-mono text-xs text-slate-500">
                      /{brand.slug}
                    </td>
                    <td className="p-3.5">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setViewingBrand(brand)}
                          aria-label="View Brand Details"
                          title="View Brand Details"
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-teal-200 bg-teal-50 text-teal-800 transition hover:bg-teal-100"
                        >
                          <EyeIcon />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(brand)}
                          aria-label="Edit Brand"
                          title="Edit Brand"
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition hover:bg-slate-100"
                        >
                          <PencilIcon />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(brand)}
                          aria-label="Delete Brand"
                          title="Delete Brand"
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
