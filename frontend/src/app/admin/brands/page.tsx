"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { Container } from "@/components";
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
    <main className="min-h-screen bg-slate-50 p-6">
      <Container className="max-w-5xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <Link href="/admin" className="text-xs text-slate-500 hover:underline">
              ← Back to Admin Portal
            </Link>
            <h1 className="mt-1 text-xl font-bold text-slate-900">
              Brand Management
            </h1>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            + Add Brand
          </button>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <input
            type="search"
            placeholder="Search brands..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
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

        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          {loading ? (
            <p className="text-sm text-slate-500">Loading brands...</p>
          ) : brands.length === 0 ? (
            <p className="text-sm text-slate-500">No brands found.</p>
          ) : (
            brands.map((brand) => (
              <div
                key={brand.id}
                className="flex items-center justify-between rounded-lg border border-slate-200 px-4 py-3 text-sm"
              >
                <div>
                  <span className="font-semibold text-slate-900">
                    {brand.name}
                  </span>
                  <span className="ml-2 font-mono text-xs text-slate-500">
                    /{brand.slug}
                  </span>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => openEdit(brand)}
                    className="rounded border border-slate-200 px-2.5 py-1 text-xs"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(brand)}
                    className="rounded border border-red-200 px-2.5 py-1 text-xs text-red-600"
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </Container>
    </main>
  );
}
