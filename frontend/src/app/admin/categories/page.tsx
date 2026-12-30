"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  EyeIcon,
  PencilIcon,
  PlusIcon,
  PowerIcon,
  TrashIcon,
} from "@/components/admin/AdminActionIcons";
import { AdminShell } from "@/components/admin/AdminShell";
import {
  buildCategoryCodeMap,
  CategoryFormModal,
} from "@/components/categories/CategoryFormModal";
import { ApiClientError, categoryService, productService } from "@/services";
import { storeSettingsService } from "@/services/storeSettingsService";
import type { CategoryTreeNode, ProductDetail } from "@/types";
import { formatINR } from "@/utils";

interface FlatSubcategory {
  node: CategoryTreeNode;
  parentName: string;
}

function collectSubcategories(
  nodes: CategoryTreeNode[],
  parentName = ""
): FlatSubcategory[] {
  const result: FlatSubcategory[] = [];
  for (const node of nodes) {
    if (parentName) {
      result.push({ node, parentName });
    }
    if (node.children.length > 0) {
      result.push(...collectSubcategories(node.children, node.name));
    }
  }
  return result;
}

export default function AdminCategoriesPage() {
  const [tree, setTree] = useState<CategoryTreeNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [activeTab, setActiveTab] = useState<"main" | "subcategory">("main");
  const [modalOpen, setModalOpen] = useState(false);
  const [formMode, setFormMode] = useState<"main" | "subcategory">("main");
  const [editingCategory, setEditingCategory] = useState<CategoryTreeNode | null>(null);
  const [viewingCategory, setViewingCategory] = useState<{
    node: CategoryTreeNode;
    parentName?: string;
  } | null>(null);
  const [initialParentId, setInitialParentId] = useState<string | null>(null);
  const [featuredIds, setFeaturedIds] = useState<string[]>([]);
  const [categoryExtras, setCategoryExtras] = useState<
    Record<string, { banner?: string; icon?: string }>
  >({});
  const [draggedCatId, setDraggedCatId] = useState<string | null>(null);
  const [reassignCat, setReassignCat] = useState<CategoryTreeNode | null>(null);
  const [reassignTargetId, setReassignTargetId] = useState<string>("");

  const loadTree = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [res, settings] = await Promise.all([
        categoryService.getAdminTree(),
        storeSettingsService.getPublic(),
      ]);
      setTree(res.data ?? []);
      setFeaturedIds(settings.featuredCategoryIds ?? []);
      setCategoryExtras(settings.categoryExtras ?? {});
    } catch (err) {
      setError(
        err instanceof ApiClientError
          ? err.message
          : "Failed to load category hierarchy"
      );
    } finally {
      setLoading(false);
    }
  }, []);

  async function saveCategoryExtras(
    categoryId: string,
    extras: { banner?: string; icon?: string }
  ) {
    const next = { ...categoryExtras, [categoryId]: extras };
    setCategoryExtras(next);
    await storeSettingsService.save(
      "category_extras",
      JSON.stringify(next),
      "catalog"
    );
  }

  async function saveFeaturedCategory(
    categoryId: string,
    nextFeatured: boolean
  ) {
    const nextFeaturedList = nextFeatured
      ? Array.from(new Set([...featuredIds, categoryId]))
      : featuredIds.filter((id) => id !== categoryId);

    setFeaturedIds(nextFeaturedList);

    await storeSettingsService.save(
      "homepage_featured_category_ids",
      JSON.stringify(nextFeaturedList),
      "homepage"
    );
  }

  useEffect(() => {
    void loadTree();
  }, [loadTree]);

  function handleTabClick(tab: "main" | "subcategory") {
    setActiveTab(tab);
    setModalOpen(false);
    setEditingCategory(null);
    setViewingCategory(null);
  }

  function openAddForActiveTab() {
    setViewingCategory(null);
    setEditingCategory(null);
    setFormMode(activeTab);
    setInitialParentId(activeTab === "subcategory" ? tree[0]?.id ?? null : null);
    setModalOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openAddChild(parent: CategoryTreeNode) {
    setViewingCategory(null);
    setActiveTab("subcategory");
    setEditingCategory(null);
    setFormMode("subcategory");
    setInitialParentId(parent.id);
    setModalOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openEdit(category: CategoryTreeNode) {
    setViewingCategory(null);
    setEditingCategory(category);
    setFormMode(category.parentId ? "subcategory" : "main");
    setInitialParentId(category.parentId);
    setModalOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function handleToggleStatus(category: CategoryTreeNode) {
    setError(null);
    try {
      await categoryService.toggleStatus(category.id, !category.isActive);
      await loadTree();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Status update failed");
    }
  }

  async function handleDelete(category: CategoryTreeNode) {
    const assignedCount = category.totalProductCount ?? category.productCount ?? 0;
    if (assignedCount > 0) {
      const firstOther = tree.find((c) => c.id !== category.id);
      setReassignTargetId(firstOther?.id ?? "");
      setReassignCat(category);
      return;
    }
    if (!window.confirm(`Delete category "${category.name}"?`)) return;
    setError(null);
    try {
      await categoryService.remove(category.id);
      await loadTree();
    } catch (err) {
      if (err instanceof ApiClientError && err.message.toLowerCase().includes("product")) {
        const firstOther = tree.find((c) => c.id !== category.id);
        setReassignTargetId(firstOther?.id ?? "");
        setReassignCat(category);
        return;
      }
      setError(err instanceof ApiClientError ? err.message : "Delete failed");
    }
  }

  async function handleConfirmReassignDelete() {
    if (!reassignCat || !reassignTargetId) return;
    setError(null);
    try {
      await categoryService.remove(reassignCat.id, reassignTargetId);
      setReassignCat(null);
      await loadTree();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Reassign & delete failed");
    }
  }

  async function handleDropMainCategory(targetId: string) {
    if (!draggedCatId || draggedCatId === targetId) return;
    const ids = tree.map((c) => c.id);
    const fromIdx = ids.indexOf(draggedCatId);
    const toIdx = ids.indexOf(targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const reordered = [...ids];
    const [moved] = reordered.splice(fromIdx, 1);
    reordered.splice(toIdx, 0, moved);
    setDraggedCatId(null);
    try {
      await categoryService.reorder(moved, toIdx, reordered);
      await loadTree();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Reorder failed");
    }
  }

  const matchesFilter = (cat: CategoryTreeNode) => {
    const term = searchTerm.trim().toLowerCase();
    const matchesSearch =
      !term ||
      cat.name.toLowerCase().includes(term) ||
      cat.slug.toLowerCase().includes(term);
    const matchesStatus =
      statusFilter === "all" ||
      (statusFilter === "active" ? cat.isActive : !cat.isActive);
    return matchesSearch && matchesStatus;
  };

  const visibleMainCategories = tree.filter(matchesFilter);
  const visibleSubcategories = collectSubcategories(tree).filter((item) =>
    matchesFilter(item.node)
  );

  return (
    <AdminShell
      title="Category Management"
      searchValue={searchTerm}
      onSearchChange={setSearchTerm}
      searchPlaceholder={
        activeTab === "main"
          ? "Search main categories..."
          : "Search subcategories..."
      }
      headerFilter={
        <select
          value={statusFilter}
          onChange={(e) =>
            setStatusFilter(e.target.value as "all" | "active" | "inactive")
          }
          className="h-9 rounded-full border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition hover:border-teal-600 focus:border-teal-700 focus:outline-none"
        >
          <option value="all">All Statuses</option>
          <option value="active">Active Only</option>
          <option value="inactive">Disabled Only</option>
        </select>
      }
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => handleTabClick("main")}
                className={`rounded-md px-3.5 py-1.5 transition ${
                  activeTab === "main"
                    ? "bg-teal-700 text-white shadow-sm"
                    : "text-slate-700 hover:bg-white hover:text-teal-700"
                }`}
              >
                Main Categories ({tree.length})
              </button>
              <button
                type="button"
                onClick={() => handleTabClick("subcategory")}
                className={`rounded-md px-3.5 py-1.5 transition ${
                  activeTab === "subcategory"
                    ? "bg-teal-700 text-white shadow-sm"
                    : "text-slate-700 hover:bg-white hover:text-teal-700"
                }`}
              >
                Subcategories ({collectSubcategories(tree).length})
              </button>
            </div>
          </div>

          <button
            type="button"
            onClick={() =>
              modalOpen ? setModalOpen(false) : openAddForActiveTab()
            }
            className="rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-teal-800"
          >
            {modalOpen
              ? "Close Form"
              : activeTab === "main"
              ? "+ Add Main Category"
              : "+ Add Subcategory"}
          </button>
        </div>

        {error && (
          <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {reassignCat && (
          <div className="rounded-xl border border-amber-300 bg-amber-50/70 p-4 shadow-sm">
            <h3 className="text-sm font-bold text-amber-900">
              Reassign Products Before Deleting &ldquo;{reassignCat.name}&rdquo;
            </h3>
            <p className="mt-1 text-xs text-amber-800">
              This category has assigned products. Select another category to move them to before deleting:
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <select
                value={reassignTargetId}
                onChange={(e) => setReassignTargetId(e.target.value)}
                className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-900"
              >
                {tree
                  .filter((c) => c.id !== reassignCat.id)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
              <button
                type="button"
                disabled={!reassignTargetId}
                onClick={() => void handleConfirmReassignDelete()}
                className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                Reassign &amp; Delete
              </button>
              <button
                type="button"
                onClick={() => setReassignCat(null)}
                className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700"
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {modalOpen ? (
          <CategoryFormModal
            isOpen={modalOpen}
            mode={formMode}
            editingCategory={editingCategory}
            initialParentId={initialParentId}
            tree={tree}
            isFeatured={
              editingCategory ? featuredIds.includes(editingCategory.id) : false
            }
            initialExtras={
              editingCategory ? categoryExtras[editingCategory.id] : undefined
            }
            onSaveFeatured={saveFeaturedCategory}
            onSaveExtras={saveCategoryExtras}
            onClose={() => setModalOpen(false)}
            onSaved={loadTree}
          />
        ) : viewingCategory ? (
          <div className="rounded-xl border border-teal-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-3">
                {viewingCategory.node.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={viewingCategory.node.image}
                    alt={viewingCategory.node.name}
                    className="h-12 w-12 rounded-xl object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-teal-50 text-base font-bold text-teal-800">
                    {viewingCategory.node.name.slice(0, 1).toUpperCase()}
                  </div>
                )}
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                    {viewingCategory.parentName ? "Subcategory Details" : "Main Category Details"}
                  </p>
                  <h3 className="text-base font-bold text-slate-900">
                    {viewingCategory.node.name}
                  </h3>
                  <p className="font-mono text-xs text-slate-500">
                    /{viewingCategory.node.fullPath}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => openEdit(viewingCategory.node)}
                  className="rounded-md border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Edit
                </button>
                <Link
                  href={`/categories/${viewingCategory.node.fullPath}`}
                  target="_blank"
                  className="rounded-md border border-teal-200 bg-teal-50 px-3 py-1.5 text-xs font-semibold text-teal-800 hover:bg-teal-100"
                >
                  Open on Storefront ↗
                </Link>
                <button
                  type="button"
                  onClick={() => setViewingCategory(null)}
                  className="rounded-md border border-slate-200 px-3 py-1.5 text-xs text-slate-600 hover:bg-slate-50"
                >
                  Close
                </button>
              </div>
            </div>
            <div className="mt-4 grid gap-3 text-xs sm:grid-cols-3">
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Status</p>
                <p className="mt-0.5 font-semibold text-slate-900">
                  {viewingCategory.node.isActive ? "Active (Visible on Storefront)" : "Disabled (Hidden)"}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">URL Slug</p>
                <p className="mt-0.5 font-mono text-slate-900">
                  {viewingCategory.node.slug}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  {viewingCategory.parentName ? "Parent Category" : "Subcategories"}
                </p>
                <p className="mt-0.5 text-slate-900">
                  {viewingCategory.parentName
                    ? viewingCategory.parentName
                    : viewingCategory.node.children.length > 0
                    ? viewingCategory.node.children.map((c) => c.name).join(", ")
                    : "None"}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Category ID</p>
                <p className="mt-0.5 truncate font-mono font-semibold text-slate-900">
                  {buildCategoryCodeMap(tree).get(viewingCategory.node.id) ?? "CAT-001"}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Parent ID</p>
                <p className="mt-0.5 truncate font-mono text-slate-700">
                  {viewingCategory.node.parentId
                    ? buildCategoryCodeMap(tree).get(viewingCategory.node.parentId) ??
                      viewingCategory.node.parentId
                    : "0 (Root Category)"}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">SEO Title</p>
                <p className="mt-0.5 text-slate-900">
                  {viewingCategory.node.metaTitle || "—"}
                </p>
              </div>
              <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-2.5 sm:col-span-3">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">SEO Description</p>
                <p className="mt-0.5 text-slate-900">
                  {viewingCategory.node.metaDescription || "—"}
                </p>
              </div>
            </div>
            <div className="mt-3 rounded-lg border border-slate-100 bg-slate-50/70 p-2.5 text-xs">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Image URL</p>
              <p className="mt-0.5 break-all font-mono text-slate-700">
                {viewingCategory.node.image || "—"}
              </p>
            </div>
            <div className="mt-3 rounded-lg border border-slate-100 bg-slate-50/70 p-2.5 text-xs">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">Description</p>
              <p className="mt-0.5 text-slate-700">
                {viewingCategory.node.description || "—"}
              </p>
            </div>
            <CategoryProductList
              categorySlug={viewingCategory.node.slug}
              hasSubcategories={viewingCategory.node.children.length > 0}
            />
          </div>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-sm">
            {loading ? (
              <p className="p-5 text-sm text-slate-500">Loading categories...</p>
            ) : activeTab === "main" ? (
              visibleMainCategories.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-10 text-center">
                  <p className="text-sm font-medium text-slate-600">
                    No main categories found.
                  </p>
                  <button
                    type="button"
                    onClick={openAddForActiveTab}
                    className="mt-3 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                  >
                    + Add Main Category
                  </button>
                </div>
              ) : (
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="p-3.5">Category</th>
                      <th className="p-3.5">Slug</th>
                      <th className="p-3.5">Subcategories</th>
                      <th className="p-3.5">Products</th>
                      <th className="p-3.5">Status</th>
                      <th className="p-3.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visibleMainCategories.map((cat) => (
                      <tr
                        key={cat.id}
                        draggable
                        onDragStart={() => setDraggedCatId(cat.id)}
                        onDragOver={(e) => e.preventDefault()}
                        onDrop={() => void handleDropMainCategory(cat.id)}
                        title="Drag to reorder category"
                        className={`cursor-move hover:bg-slate-50/70 ${
                          draggedCatId === cat.id ? "opacity-50" : ""
                        }`}
                      >
                        <td className="p-3.5">
                          <div className="flex items-center gap-3">
                            <span className="text-slate-400 select-none" aria-hidden="true">⋮⋮</span>
                            {categoryExtras[cat.id]?.icon && (
                              <span className="text-base" aria-hidden="true">
                                {categoryExtras[cat.id].icon}
                              </span>
                            )}
                            {cat.image ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={cat.image}
                                alt={cat.name}
                                className="h-8 w-8 rounded-lg object-cover"
                              />
                            ) : (
                              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-teal-50 text-xs font-bold text-teal-800">
                                {cat.name.slice(0, 1).toUpperCase()}
                              </div>
                            )}
                            <span className="font-semibold text-slate-900">
                              {cat.name}
                            </span>
                          </div>
                        </td>
                        <td className="p-3.5 font-mono text-xs text-slate-600">
                          /{cat.slug}
                        </td>
                        <td className="p-3.5">
                          <span className="rounded-full bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
                            {cat.children.length}
                          </span>
                        </td>
                        <td className="p-3.5">
                          <ProductCountBadge node={cat} />
                        </td>
                        <td className="p-3.5">
                          <div className="flex flex-wrap items-center gap-1">
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                                cat.isActive
                                  ? "bg-emerald-50 text-emerald-700"
                                  : "bg-amber-50 text-amber-700"
                              }`}
                            >
                              {cat.isActive ? "Active" : "Disabled"}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                void saveFeaturedCategory(
                                  cat.id,
                                  !featuredIds.includes(cat.id)
                                )
                              }
                              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${
                                featuredIds.includes(cat.id)
                                  ? "bg-teal-700 text-white"
                                  : "border border-slate-200 bg-white text-slate-500 hover:border-teal-300 hover:text-teal-700"
                              }`}
                              title="Toggle Featured Category on Homepage"
                            >
                              {featuredIds.includes(cat.id) ? "★ Featured" : "+ Featured"}
                            </button>
                          </div>
                        </td>
                        <td className="p-3.5">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setViewingCategory({ node: cat });
                                window.scrollTo({ top: 0, behavior: "smooth" });
                              }}
                              aria-label="View Category Details"
                              title="View Category Details"
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-teal-200 bg-teal-50 text-teal-800 transition hover:bg-teal-100"
                            >
                              <EyeIcon />
                            </button>
                            <button
                              type="button"
                              onClick={() => openAddChild(cat)}
                              aria-label="Add Subcategory"
                              title="Add Subcategory"
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100"
                            >
                              <PlusIcon />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEdit(cat)}
                              aria-label="Edit Category"
                              title="Edit Category"
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100"
                            >
                              <PencilIcon />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(cat)}
                              aria-label={cat.isActive ? "Disable Category" : "Enable Category"}
                              title={cat.isActive ? "Disable Category" : "Enable Category"}
                              className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                                cat.isActive
                                  ? "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100"
                                  : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                              }`}
                            >
                              <PowerIcon />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDelete(cat)}
                              aria-label="Delete Category"
                              title="Delete Category"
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
              )
            ) : visibleSubcategories.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-10 text-center">
                <p className="text-sm font-medium text-slate-600">
                  No subcategories found.
                </p>
                <button
                  type="button"
                  onClick={openAddForActiveTab}
                  className="mt-3 rounded-lg bg-teal-700 px-4 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  + Add Subcategory
                </button>
              </div>
            ) : (
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="p-3.5">Subcategory</th>
                    <th className="p-3.5">Parent Category</th>
                    <th className="p-3.5">Path</th>
                    <th className="p-3.5">Products</th>
                    <th className="p-3.5">Status</th>
                    <th className="p-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visibleSubcategories.map(({ node: sub, parentName }) => (
                    <tr key={sub.id} className="hover:bg-slate-50/70">
                      <td className="p-3.5">
                        <div className="flex items-center gap-3">
                          {sub.image ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={sub.image}
                              alt={sub.name}
                              className="h-8 w-8 rounded-lg object-cover"
                            />
                          ) : (
                            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600">
                              {sub.name.slice(0, 1).toUpperCase()}
                            </div>
                          )}
                          <span className="font-semibold text-slate-900">
                            {sub.name}
                          </span>
                        </div>
                      </td>
                      <td className="p-3.5">
                        <span className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-0.5 text-xs font-semibold text-teal-800">
                          {parentName}
                        </span>
                      </td>
                      <td className="p-3.5 font-mono text-xs text-slate-600">
                        /{sub.fullPath}
                      </td>
                      <td className="p-3.5">
                        <ProductCountBadge node={sub} />
                      </td>
                      <td className="p-3.5">
                        <div className="flex flex-wrap items-center gap-1">
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                              sub.isActive
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {sub.isActive ? "Active" : "Disabled"}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              void saveFeaturedCategory(
                                sub.id,
                                !featuredIds.includes(sub.id)
                              )
                            }
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition ${
                              featuredIds.includes(sub.id)
                                ? "bg-teal-700 text-white"
                                : "border border-slate-200 bg-white text-slate-500 hover:border-teal-300 hover:text-teal-700"
                            }`}
                            title="Toggle Featured Category on Homepage"
                          >
                            {featuredIds.includes(sub.id) ? "★ Featured" : "+ Featured"}
                          </button>
                        </div>
                      </td>
                      <td className="p-3.5">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => {
                              setViewingCategory({ node: sub, parentName });
                              window.scrollTo({ top: 0, behavior: "smooth" });
                            }}
                            aria-label="View Subcategory Details"
                            title="View Subcategory Details"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-teal-200 bg-teal-50 text-teal-800 transition hover:bg-teal-100"
                          >
                            <EyeIcon />
                          </button>
                          <button
                            type="button"
                            onClick={() => openEdit(sub)}
                            aria-label="Edit Subcategory"
                            title="Edit Subcategory"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-100"
                          >
                            <PencilIcon />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleToggleStatus(sub)}
                            aria-label={sub.isActive ? "Disable Subcategory" : "Enable Subcategory"}
                            title={sub.isActive ? "Disable Subcategory" : "Enable Subcategory"}
                            className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
                              sub.isActive
                                ? "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100"
                                : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                            }`}
                          >
                            <PowerIcon />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDelete(sub)}
                            aria-label="Delete Subcategory"
                            title="Delete Subcategory"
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
        )}
      </div>
    </AdminShell>
  );
}

const STATUS_STYLES: Record<string, string> = {
  ACTIVE: "bg-emerald-50 text-emerald-700",
  DRAFT: "bg-amber-50 text-amber-700",
  ARCHIVED: "bg-slate-100 text-slate-600",
};

/** The products in a category and its subcategories, shown in its details panel. */
function CategoryProductList({
  categorySlug,
  hasSubcategories,
}: {
  categorySlug: string;
  hasSubcategories: boolean;
}) {
  const [products, setProducts] = useState<ProductDetail[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);
    productService
      .listAdmin({ categorySlug, limit: 100 })
      .then((res) => {
        if (cancelled) return;
        setProducts(res.data?.items ?? []);
        setTotal(res.data?.pagination.total ?? 0);
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err instanceof ApiClientError ? err.message : "Could not load products");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [categorySlug]);

  return (
    <div className="mt-3 rounded-lg border border-slate-100 text-xs">
      <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/70 px-2.5 py-2">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
          Products {loading ? "" : `(${total})`}
          {hasSubcategories && (
            <span className="ml-1 normal-case tracking-normal text-slate-400">
              · including subcategories
            </span>
          )}
        </p>
      </div>
      {loading ? (
        <p className="px-2.5 py-3 text-slate-500">Loading products…</p>
      ) : error ? (
        <p className="px-2.5 py-3 text-red-600">{error}</p>
      ) : products.length === 0 ? (
        <p className="px-2.5 py-3 text-slate-500">No products in this category yet.</p>
      ) : (
        <div className="max-h-96 overflow-y-auto">
          <table className="w-full text-left">
            <thead className="sticky top-0 bg-white text-[10px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-2.5 py-2 font-semibold">Product</th>
                <th className="px-2.5 py-2 font-semibold">SKU</th>
                <th className="px-2.5 py-2 text-right font-semibold">Price</th>
                <th className="px-2.5 py-2 font-semibold">Stock</th>
                <th className="px-2.5 py-2 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {products.map((p) => {
                const image = p.images.find((i) => i.isPrimary) ?? p.images[0];
                const stock = p.variants.reduce(
                  (sum, v) => sum + (v.inventory?.quantityOnHand ?? 0),
                  0
                );
                return (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-2.5 py-2">
                      <div className="flex items-center gap-2">
                        {image ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={image.url}
                            alt={image.altText ?? p.name}
                            className="h-8 w-8 shrink-0 rounded object-cover"
                          />
                        ) : (
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded bg-slate-100 text-[10px] text-slate-400">
                            —
                          </div>
                        )}
                        {p.status === "ACTIVE" ? (
                          <Link
                            href={`/products/${p.slug}`}
                            target="_blank"
                            className="line-clamp-2 font-medium text-slate-900 hover:text-teal-700 hover:underline"
                            title={p.name}
                          >
                            {p.name}
                          </Link>
                        ) : (
                          <span className="line-clamp-2 font-medium text-slate-900" title={p.name}>
                            {p.name}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-2.5 py-2 font-mono text-slate-600">{p.sku}</td>
                    <td className="whitespace-nowrap px-2.5 py-2 text-right font-semibold text-slate-900">
                      {formatINR(p.basePrice)}
                    </td>
                    <td className="whitespace-nowrap px-2.5 py-2 text-slate-700">{stock}</td>
                    <td className="px-2.5 py-2">
                      <span
                        className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          STATUS_STYLES[p.status] ?? "bg-slate-100 text-slate-600"
                        }`}
                      >
                        {p.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          {total > products.length && (
            <p className="border-t border-slate-100 px-2.5 py-2 text-slate-500">
              Showing the first {products.length} of {total} products.
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/** Products in a category and its subcategories: all of them, and how many are live. */
function ProductCountBadge({ node }: { node: CategoryTreeNode }) {
  const total = node.totalProductCount ?? node.productCount ?? 0;
  const live = node.productCount ?? 0;
  return (
    <div className="flex flex-col gap-0.5">
      <span className="w-fit rounded-full bg-sky-50 px-2.5 py-0.5 text-xs font-semibold text-sky-800">
        {total}
      </span>
      {total !== live && <span className="text-[10px] text-slate-500">{live} live</span>}
    </div>
  );
}
