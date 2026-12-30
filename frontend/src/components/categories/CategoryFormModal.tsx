"use client";

import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { ApiClientError, categoryService } from "@/services";
import type { CategoryPayload, CategoryTreeNode } from "@/types";

interface CategoryFormModalProps {
  isOpen: boolean;
  mode?: "main" | "subcategory";
  editingCategory: CategoryTreeNode | null;
  initialParentId: string | null;
  tree: CategoryTreeNode[];
  isFeatured?: boolean;
  initialExtras?: { banner?: string; icon?: string };
  onSaveFeatured?: (categoryId: string, featured: boolean) => Promise<void>;
  onSaveExtras?: (
    categoryId: string,
    extras: { banner?: string; icon?: string }
  ) => Promise<void>;
  onClose: () => void;
  onSaved: () => Promise<void>;
}

interface ParentOption {
  id: string;
  label: string;
  disabled: boolean;
}

export function buildCategoryCodeMap(
  nodes: CategoryTreeNode[]
): Map<string, string> {
  const map = new Map<string, string>();
  let seq = 1;
  const walk = (items: CategoryTreeNode[]) => {
    for (const item of items) {
      map.set(item.id, `CAT-${String(seq++).padStart(3, "0")}`);
      if (item.children.length > 0) walk(item.children);
    }
  };
  walk(nodes);
  return map;
}

function collectSubtreeIds(
  node: CategoryTreeNode,
  ids: Set<string> = new Set<string>()
): Set<string> {
  ids.add(node.id);
  for (const child of node.children) {
    collectSubtreeIds(child, ids);
  }
  return ids;
}

function flattenTreeOptions(
  nodes: CategoryTreeNode[],
  excludedIds: Set<string>,
  depth = 0
): ParentOption[] {
  const options: ParentOption[] = [];
  for (const node of nodes) {
    const prefix = depth > 0 ? `${"— ".repeat(depth)}` : "";
    options.push({
      id: node.id,
      label: `${prefix}${node.name}`,
      disabled: excludedIds.has(node.id),
    });
    if (node.children.length > 0) {
      options.push(...flattenTreeOptions(node.children, excludedIds, depth + 1));
    }
  }
  return options;
}

function toSlug(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function CategoryFormModal({
  isOpen,
  mode = "main",
  editingCategory,
  initialParentId,
  tree,
  isFeatured = false,
  initialExtras,
  onSaveFeatured,
  onSaveExtras,
  onClose,
  onSaved,
}: CategoryFormModalProps) {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState("");
  const [banner, setBanner] = useState("");
  const [icon, setIcon] = useState("");
  const [sortOrder, setSortOrder] = useState("0");
  const [parentId, setParentId] = useState<string>("");
  const [isActive, setIsActive] = useState(true);
  const [featured, setFeatured] = useState(false);
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [metaKeywords, setMetaKeywords] = useState("");
  const [uploading, setUploading] = useState(false);
  const [uploadingBanner, setUploadingBanner] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setError(null);
    if (editingCategory) {
      setName(editingCategory.name);
      setSlug(editingCategory.slug);
      setDescription(editingCategory.description ?? "");
      setImage(editingCategory.image ?? "");
      setBanner(initialExtras?.banner ?? "");
      setIcon(initialExtras?.icon ?? "");
      setSortOrder(String(editingCategory.sortOrder ?? 0));
      setParentId(editingCategory.parentId ?? "");
      setIsActive(editingCategory.isActive);
      setFeatured(isFeatured);
      setMetaTitle(editingCategory.metaTitle ?? "");
      setMetaDescription(editingCategory.metaDescription ?? "");
      setMetaKeywords(editingCategory.metaKeywords ?? "");
    } else {
      setName("");
      setSlug("");
      setDescription("");
      setImage("");
      setBanner("");
      setIcon("");
      setSortOrder("0");
      setParentId(
        mode === "main"
          ? ""
          : initialParentId ?? tree[0]?.id ?? ""
      );
      setIsActive(true);
      setFeatured(false);
      setMetaTitle("");
      setMetaDescription("");
      setMetaKeywords("");
    }
  }, [isOpen, mode, editingCategory, initialParentId, tree, isFeatured, initialExtras]);

  const parentOptions = useMemo(() => {
    const excluded = editingCategory
      ? collectSubtreeIds(editingCategory)
      : new Set<string>();
    return flattenTreeOptions(tree, excluded);
  }, [tree, editingCategory]);

  if (!isOpen) return null;

  async function handleFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setError(null);
    try {
      const uploaded = await categoryService.uploadImage(file);
      setImage(uploaded.url);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Image upload failed"
      );
    } finally {
      setUploading(false);
    }
  }

  async function handleBannerFileChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingBanner(true);
    setError(null);
    try {
      const uploaded = await categoryService.uploadImage(file);
      setBanner(uploaded.url);
    } catch (err) {
      setError(
        err instanceof ApiClientError ? err.message : "Banner upload failed"
      );
    } finally {
      setUploadingBanner(false);
    }
  }

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);

    const payload: CategoryPayload = {
      name: name.trim(),
      slug: slug.trim(),
      description: description.trim() || null,
      image: image.trim() || null,
      parentId: parentId || null,
      isActive,
      sortOrder: Number.parseInt(sortOrder, 10) || 0,
      metaTitle: metaTitle.trim() || null,
      metaDescription: metaDescription.trim() || null,
      metaKeywords: metaKeywords.trim() || null,
    };

    try {
      const saved = editingCategory
        ? await categoryService.update(editingCategory.id, payload)
        : await categoryService.create(payload);
      const savedId = editingCategory?.id ?? saved.data?.id;
      if (savedId && onSaveFeatured) {
        await onSaveFeatured(savedId, featured);
      }
      if (savedId && onSaveExtras) {
        await onSaveExtras(savedId, {
          ...(banner.trim() ? { banner: banner.trim() } : {}),
          ...(icon.trim() ? { icon: icon.trim() } : {}),
        });
      }
      await onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Save failed");
    } finally {
      setSubmitting(false);
    }
  }

  const labelClass = "block text-[11px] font-semibold uppercase tracking-wide text-slate-600";
  const fieldClass =
    "mt-1 w-full rounded-lg border border-slate-300 bg-slate-50/70 px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 transition focus:border-teal-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-100";

  return (
    <div className="rounded-2xl border border-teal-200/80 bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-wider text-teal-700">
            Category Editor
          </p>
          <h2 className="mt-0.5 text-base font-bold text-slate-900">
            {editingCategory
              ? "Edit Category"
              : mode === "subcategory"
              ? "Create Subcategory"
              : "Create Main Category"}
          </h2>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
        >
          Close
        </button>
      </div>

      {error && (
        <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-xs">
        {editingCategory && (() => {
          const codeMap = buildCategoryCodeMap(tree);
          const displayId = codeMap.get(editingCategory.id) ?? "CAT-001";
          const displayParentId = parentId
            ? codeMap.get(parentId) ?? parentId
            : "0 (Root Category)";
          return (
          <div className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-2">
            <div>
              <span className={labelClass}>Category ID</span>
              <p className="truncate font-mono text-xs font-semibold text-slate-900">
                {displayId}
              </p>
            </div>
            <div>
              <span className={labelClass}>Parent ID</span>
              <p className="truncate font-mono text-xs font-semibold text-slate-700">
                {displayParentId}
              </p>
            </div>
          </div>
          );
        })()}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Category Name</label>
            <input
              type="text"
              required
              placeholder="e.g. Cables & Wires"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!editingCategory) setSlug(toSlug(e.target.value));
              }}
              className={fieldClass}
            />
          </div>

          <div>
            <label className={labelClass}>URL Slug</label>
            <input
              type="text"
              required
              placeholder="e.g. cables-and-wires"
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className={`${fieldClass} font-mono`}
            />
          </div>
        </div>

        {(editingCategory || mode === "subcategory") && (
          <div>
            <label className={labelClass}>Parent Category</label>
            <select
              required={!editingCategory && mode === "subcategory"}
              value={parentId}
              onChange={(e) => setParentId(e.target.value)}
              className={fieldClass}
            >
              {editingCategory ? (
                <option value="">None (Root Category)</option>
              ) : (
                <option value="" disabled>
                  Select a Main Category...
                </option>
              )}
              {parentOptions.map((opt) => (
                <option key={opt.id} value={opt.id} disabled={opt.disabled}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className={labelClass}>Description</label>
          <textarea
            rows={2}
            placeholder="Brief description shown on storefront category cards..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className={fieldClass}
          />
        </div>

        <div>
          <label className={labelClass}>
            Category Image (Cloudinary Upload or URL)
          </label>
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            {image.trim() ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={image.trim()}
                alt={name || "Category preview"}
                className="h-12 w-12 flex-shrink-0 rounded-xl border border-slate-200 bg-slate-50 object-contain p-1"
              />
            ) : (
              <div className="flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 text-[10px] font-medium text-slate-400">
                Preview
              </div>
            )}
            <input
              type="text"
              placeholder="https://..."
              value={image}
              onChange={(e) => setImage(e.target.value)}
              className="min-w-[220px] flex-1 rounded-lg border border-slate-300 bg-slate-50/70 px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 transition focus:border-teal-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-100"
            />
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 transition hover:bg-teal-100">
              <span>{uploading ? "Uploading..." : "Upload Image"}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass}>Category Icon (Emoji or Icon URL)</label>
            <input
              type="text"
              placeholder="e.g. ⚡ or https://..."
              value={icon}
              onChange={(e) => setIcon(e.target.value)}
              className={fieldClass}
            />
          </div>
          <div>
            <label className={labelClass}>Display Order</label>
            <input
              type="number"
              min={0}
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
              className={fieldClass}
            />
          </div>
        </div>

        <div>
          <label className={labelClass}>
            Category Banner (Wide Header Image URL or Upload)
          </label>
          <div className="mt-1 flex flex-wrap items-center gap-2.5">
            <input
              type="text"
              placeholder="https://..."
              value={banner}
              onChange={(e) => setBanner(e.target.value)}
              className="min-w-[220px] flex-1 rounded-lg border border-slate-300 bg-slate-50/70 px-3 py-1.5 text-xs text-slate-900 placeholder:text-slate-400 transition focus:border-teal-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-100"
            />
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 transition hover:bg-teal-100">
              <span>{uploadingBanner ? "Uploading..." : "Upload Banner"}</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleBannerFileChange}
                className="hidden"
              />
            </label>
          </div>
        </div>

        <div className="grid gap-2 sm:grid-cols-2">
          <label className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-teal-300">
            <span>Visible on Storefront (Active)</span>
            <input
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
            />
          </label>
          <label className="flex w-full cursor-pointer items-center justify-between rounded-lg border border-slate-200 bg-slate-50/70 px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-teal-300">
            <span>Featured Category (Homepage)</span>
            <input
              type="checkbox"
              checked={featured}
              onChange={(e) => setFeatured(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-slate-300 text-teal-700 focus:ring-teal-600"
            />
          </label>
        </div>

        <div className="space-y-3 rounded-xl border border-slate-200/80 bg-slate-50/40 p-3.5">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            SEO &amp; Search Metadata (Optional)
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass}>SEO Title</label>
              <input
                type="text"
                placeholder="Meta title for search engines"
                value={metaTitle}
                onChange={(e) => setMetaTitle(e.target.value)}
                className={fieldClass}
              />
            </div>
            <div>
              <label className={labelClass}>SEO Description</label>
              <input
                type="text"
                placeholder="Meta description for search engines"
                value={metaDescription}
                onChange={(e) => setMetaDescription(e.target.value)}
                className={fieldClass}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass}>SEO Keywords</label>
              <input
                type="text"
                placeholder="Comma-separated keywords"
                value={metaKeywords}
                onChange={(e) => setMetaKeywords(e.target.value)}
                className={fieldClass}
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={submitting || uploading}
            className="rounded-lg bg-gradient-to-r from-teal-700 to-teal-800 px-4 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:from-teal-800 hover:to-slate-900 disabled:opacity-50"
          >
            {submitting ? "Saving..." : "Save Category"}
          </button>
        </div>
      </form>
    </div>
  );
}
