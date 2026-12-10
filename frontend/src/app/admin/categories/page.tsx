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
import { CategoryFormModal } from "@/components/categories/CategoryFormModal";
import { ApiClientError, categoryService } from "@/services";
import type { CategoryTreeNode } from "@/types";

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
  const [initialParentId, setInitialParentId] = useState<string | null>(null);

  const loadTree = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await categoryService.getAdminTree();
      setTree(res.data ?? []);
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

  useEffect(() => {
    void loadTree();
  }, [loadTree]);

  function handleTabClick(tab: "main" | "subcategory") {
    setActiveTab(tab);
    setModalOpen(false);
    setEditingCategory(null);
  }

  function openAddForActiveTab() {
    setEditingCategory(null);
    setFormMode(activeTab);
    setInitialParentId(activeTab === "subcategory" ? tree[0]?.id ?? null : null);
    setModalOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openAddChild(parent: CategoryTreeNode) {
    setActiveTab("subcategory");
    setEditingCategory(null);
    setFormMode("subcategory");
    setInitialParentId(parent.id);
    setModalOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openEdit(category: CategoryTreeNode) {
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
    setError(null);
    try {
      await categoryService.remove(category.id);
      await loadTree();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Delete failed");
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
    >
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as "all" | "active" | "inactive")
              }
              className="rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700"
            >
              <option value="all">All Statuses</option>
              <option value="active">Active Only</option>
              <option value="inactive">Disabled Only</option>
            </select>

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

        {modalOpen ? (
          <CategoryFormModal
            isOpen={modalOpen}
            mode={formMode}
            editingCategory={editingCategory}
            initialParentId={initialParentId}
            tree={tree}
            onClose={() => setModalOpen(false)}
            onSaved={loadTree}
          />
        ) : (
          <div className="space-y-2.5 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            {loading ? (
              <p className="text-sm text-slate-500">Loading categories...</p>
            ) : activeTab === "main" ? (
              visibleMainCategories.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 py-10 text-center">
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
                visibleMainCategories.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 border-l-4 border-l-teal-700 bg-white px-4 py-3 text-sm transition hover:bg-slate-50/70"
                  >
                    <div className="flex items-center gap-3">
                      {cat.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={cat.image}
                          alt={cat.name}
                          className="h-9 w-9 rounded-lg object-cover"
                        />
                      ) : (
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-teal-50 text-xs font-bold text-teal-800">
                          {cat.name.slice(0, 1).toUpperCase()}
                        </div>
                      )}
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-bold text-slate-900">
                            {cat.name}
                          </span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-600">
                            /{cat.slug}
                          </span>
                          <span className="rounded-full bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800">
                            {cat.children.length}{" "}
                            {cat.children.length === 1
                              ? "Subcategory"
                              : "Subcategories"}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                              cat.isActive
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {cat.isActive ? "Active" : "Disabled"}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Link
                        href={`/categories/${cat.fullPath}`}
                        target="_blank"
                        aria-label="View on Storefront"
                        title="View on Storefront"
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-teal-200 bg-teal-50 text-teal-800 transition hover:bg-teal-100"
                      >
                        <EyeIcon />
                      </Link>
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
                  </div>
                ))
              )
            ) : visibleSubcategories.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 py-10 text-center">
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
              visibleSubcategories.map(({ node: sub, parentName }) => (
                <div
                  key={sub.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/50 px-4 py-3 text-sm transition hover:bg-slate-100/70"
                >
                  <div className="flex items-center gap-3">
                    {sub.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={sub.image}
                        alt={sub.name}
                        className="h-9 w-9 rounded-lg object-cover"
                      />
                    ) : (
                      <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-xs font-bold text-slate-600 ring-1 ring-slate-200">
                        {sub.name.slice(0, 1).toUpperCase()}
                      </div>
                    )}
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-900">
                          {sub.name}
                        </span>
                        <span className="rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[11px] font-semibold text-teal-800">
                          Parent: {parentName}
                        </span>
                        <span className="rounded bg-white px-1.5 py-0.5 font-mono text-xs text-slate-600 ring-1 ring-slate-200">
                          /{sub.fullPath}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                            sub.isActive
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-amber-50 text-amber-700"
                          }`}
                        >
                          {sub.isActive ? "Active" : "Disabled"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <Link
                      href={`/categories/${sub.fullPath}`}
                      target="_blank"
                      aria-label="View on Storefront"
                      title="View on Storefront"
                      className="flex h-8 w-8 items-center justify-center rounded-lg border border-teal-200 bg-teal-50 text-teal-800 transition hover:bg-teal-100"
                    >
                      <EyeIcon />
                    </Link>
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
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
