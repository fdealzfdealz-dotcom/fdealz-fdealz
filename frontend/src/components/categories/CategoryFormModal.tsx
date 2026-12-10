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
  onClose: () => void;
  onSaved: () => Promise<void>;
}

interface ParentOption {
  id: string;
  label: string;
  disabled: boolean;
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
  onClose,
  onSaved,
}: CategoryFormModalProps) {
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [image, setImage] = useState("");
  const [parentId, setParentId] = useState<string>("");
  const [isActive, setIsActive] = useState(true);
  const [sortOrder, setSortOrder] = useState(0);
  const [metaTitle, setMetaTitle] = useState("");
  const [metaDescription, setMetaDescription] = useState("");
  const [uploading, setUploading] = useState(false);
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
      setParentId(editingCategory.parentId ?? "");
      setIsActive(editingCategory.isActive);
      setSortOrder(editingCategory.sortOrder);
      setMetaTitle(editingCategory.metaTitle ?? "");
      setMetaDescription(editingCategory.metaDescription ?? "");
    } else {
      setName("");
      setSlug("");
      setDescription("");
      setImage("");
      setParentId(
        mode === "main"
          ? ""
          : initialParentId ?? tree[0]?.id ?? ""
      );
      setIsActive(true);
      setSortOrder(0);
      setMetaTitle("");
      setMetaDescription("");
    }
  }, [isOpen, mode, editingCategory, initialParentId, tree]);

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
      sortOrder: Number(sortOrder) || 0,
      metaTitle: metaTitle.trim() || null,
      metaDescription: metaDescription.trim() || null,
    };

    try {
      if (editingCategory) {
        await categoryService.update(editingCategory.id, payload);
      } else {
        await categoryService.create(payload);
      }
      await onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Save failed");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="rounded-xl border border-teal-200 bg-white p-6 shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 pb-3">
        <h2 className="text-base font-bold text-slate-900">
          {editingCategory
            ? "Edit Category"
            : mode === "subcategory"
            ? "Create Subcategory"
            : "Create Main Category"}
        </h2>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50 hover:text-slate-900"
        >
          Close
        </button>
      </div>

      {error && (
        <div className="mt-3 rounded-md bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-4 space-y-4 text-sm">
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block font-medium text-slate-700">Name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (!editingCategory) setSlug(toSlug(e.target.value));
              }}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700">Slug</label>
            <input
              type="text"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 font-mono"
            />
          </div>
        </div>

          {(editingCategory || mode === "subcategory") && (
            <div>
              <label className="block font-medium text-slate-700">
                Parent Category
              </label>
              <select
                required={!editingCategory && mode === "subcategory"}
                value={parentId}
                onChange={(e) => setParentId(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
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
            <label className="block font-medium text-slate-700">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700">
              Category Image (Cloudinary Upload or URL)
            </label>
            <div className="mt-1 flex gap-2">
              <input
                type="url"
                placeholder="https://..."
                value={image}
                onChange={(e) => setImage(e.target.value)}
                className="flex-1 rounded-md border border-slate-300 px-3 py-2"
              />
              <label className="cursor-pointer rounded-md border border-slate-300 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50">
                {uploading ? "Uploading..." : "Upload"}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-medium text-slate-700">
                Display Order
              </label>
              <input
                type="number"
                min={0}
                value={sortOrder}
                onChange={(e) => setSortOrder(Number(e.target.value))}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
              />
            </div>
            <div className="flex items-end pb-2">
              <label className="flex items-center gap-2 font-medium text-slate-700">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                />
                Active
              </label>
            </div>
          </div>

          <div>
            <label className="block font-medium text-slate-700">
              SEO Title
            </label>
            <input
              type="text"
              value={metaTitle}
              onChange={(e) => setMetaTitle(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
            />
          </div>

          <div>
            <label className="block font-medium text-slate-700">
              SEO Description
            </label>
            <textarea
              rows={2}
              value={metaDescription}
              onChange={(e) => setMetaDescription(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md border border-slate-300 px-4 py-2 font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || uploading}
              className="rounded-md bg-teal-700 px-4 py-2 font-medium text-white hover:bg-teal-800 disabled:opacity-50"
            >
              {submitting ? "Saving..." : "Save Category"}
            </button>
          </div>
        </form>
    </div>
  );
}
