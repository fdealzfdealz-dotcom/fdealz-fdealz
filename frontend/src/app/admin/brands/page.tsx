"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import {
  EyeIcon,
  PencilIcon,
  TrashIcon,
} from "@/components/admin/AdminActionIcons";
import { AdminShell } from "@/components/admin/AdminShell";
import { ApiClientError, brandService } from "@/services";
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
  const [showForm, setShowForm] = useState(false);

  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [logoUrl, setLogoUrl] = useState("");
  const [description, setDescription] = useState("");
  const [isActive, setIsActive] = useState(true);
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");

  const loadBrands = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await brandService.listAdmin({ search: search || undefined });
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
            className="space-y-3 rounded-xl border border-slate-200 bg-white p-6 text-sm shadow-sm"
          >
            <h2 className="text-base font-semibold text-slate-900">
              {editing ? "Edit Brand" : "New Brand"}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="text"
                required
                placeholder="Brand Name"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (!editing) setSlug(toSlug(e.target.value));
                }}
                className="rounded-md border border-slate-300 px-3 py-2"
              />
              <input
                type="text"
                required
                placeholder="brand-slug"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                className="rounded-md border border-slate-300 px-3 py-2 font-mono"
              />
              <input
                type="url"
                placeholder="Logo URL (https://...)"
                value={logoUrl}
                onChange={(e) => setLogoUrl(e.target.value)}
                className="rounded-md border border-slate-300 px-3 py-2"
              />
              <input
                type="text"
                placeholder="SEO Title"
                value={metaTitle}
                onChange={(e) => setMetaTitle(e.target.value)}
                className="rounded-md border border-slate-300 px-3 py-2"
              />
            </div>
            <textarea
              rows={2}
              placeholder="Brand Description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2"
            />
            <textarea
              rows={2}
              placeholder="SEO Description"
              value={metaDescription}
              onChange={(e) => setMetaDescription(e.target.value)}
              className="w-full rounded-md border border-slate-300 px-3 py-2"
            />
            <label className="flex items-center gap-2">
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
                className="rounded-md bg-slate-900 px-4 py-2 font-medium text-white"
              >
                Save Brand
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="rounded-md border border-slate-300 px-4 py-2"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
          {loading ? (
            <p className="p-5 text-sm text-slate-500">Loading brands...</p>
          ) : brands.length === 0 ? (
            <p className="p-5 text-sm text-slate-500">No brands found.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="p-3.5">Brand</th>
                  <th className="p-3.5">Slug</th>
                  <th className="p-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {brands.map((brand) => (
                  <tr key={brand.id} className="hover:bg-slate-50/70">
                    <td className="p-3.5 font-semibold text-slate-900">
                      {brand.name}
                    </td>
                    <td className="p-3.5 font-mono text-xs text-slate-500">
                      /{brand.slug}
                    </td>
                    <td className="p-3.5">
                      <div className="flex justify-end gap-1.5">
                        <Link
                          href={`/products?brandSlug=${encodeURIComponent(brand.slug)}`}
                          target="_blank"
                          aria-label="View Brand Products"
                          title="View Brand Products"
                          className="flex h-8 w-8 items-center justify-center rounded-lg border border-teal-200 bg-teal-50 text-teal-800 transition hover:bg-teal-100"
                        >
                          <EyeIcon />
                        </Link>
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
