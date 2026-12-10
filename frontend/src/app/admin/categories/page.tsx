"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { CategoryFormModal } from "@/components/categories/CategoryFormModal";
import { CategoryTreeRow } from "@/components/categories/CategoryTreeNode";
import { ApiClientError, categoryService } from "@/services";
import type { CategoryTreeNode } from "@/types";

export default function AdminCategoriesPage() {
  const [tree, setTree] = useState<CategoryTreeNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "inactive">("all");
  const [draggedId, setDraggedId] = useState<string | null>(null);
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

  function toggleFormMode(targetMode: "main" | "subcategory") {
    if (modalOpen && !editingCategory && formMode === targetMode) {
      setModalOpen(false);
      return;
    }
    setEditingCategory(null);
    setFormMode(targetMode);
    setInitialParentId(targetMode === "subcategory" ? tree[0]?.id ?? null : null);
    setModalOpen(true);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function openAddChild(parent: CategoryTreeNode) {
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

  async function handleDropReorder(
    sourceId: string,
    targetNode: CategoryTreeNode,
    targetSiblings: CategoryTreeNode[]
  ) {
    setDraggedId(null);
    setError(null);
    try {
      const sameParent = targetSiblings.some((s) => s.id === sourceId);
      if (sameParent) {
        const filtered = targetSiblings
          .map((s) => s.id)
          .filter((id) => id !== sourceId);
        const targetIndex = filtered.indexOf(targetNode.id);
        filtered.splice(targetIndex, 0, sourceId);
        await categoryService.reorder(sourceId, targetIndex, filtered);
      } else {
        await categoryService.move(sourceId, targetNode.parentId, targetNode.sortOrder);
      }
      await loadTree();
    } catch (err) {
      setError(err instanceof ApiClientError ? err.message : "Reorder/move failed");
    }
  }

  return (
    <AdminShell title="Category Management">
      <div className="space-y-5">
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <input
            type="search"
            placeholder="Search categories by name or slug..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="min-w-[240px] flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
          <select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as "all" | "active" | "inactive")
            }
            className="rounded-md border border-slate-300 px-3 py-2 text-sm"
          >
            <option value="all">All Statuses</option>
            <option value="active">Active Only</option>
            <option value="inactive">Disabled Only</option>
          </select>
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-100 p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => toggleFormMode("main")}
              className={`rounded-md px-3.5 py-1.5 transition ${
                modalOpen && !editingCategory && formMode === "main"
                  ? "bg-teal-700 text-white shadow-sm"
                  : "text-slate-700 hover:bg-white hover:text-teal-700"
              }`}
            >
              + Main Category
            </button>
            <button
              type="button"
              onClick={() => toggleFormMode("subcategory")}
              className={`rounded-md px-3.5 py-1.5 transition ${
                modalOpen && !editingCategory && formMode === "subcategory"
                  ? "bg-teal-700 text-white shadow-sm"
                  : "text-slate-700 hover:bg-white hover:text-teal-700"
              }`}
            >
              + Subcategory
            </button>
          </div>
        </div>

        <CategoryFormModal
          isOpen={modalOpen}
          mode={formMode}
          editingCategory={editingCategory}
          initialParentId={initialParentId}
          tree={tree}
          onClose={() => setModalOpen(false)}
          onSaved={loadTree}
        />

        {error && (
          <div className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}

        <div className="space-y-2 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          {loading ? (
            <p className="text-sm text-slate-500">Loading category tree...</p>
          ) : tree.length === 0 ? (
            <p className="text-sm text-slate-500">
              No categories found. Create a root category to begin.
            </p>
          ) : (
            tree.map((rootNode) => (
              <CategoryTreeRow
                key={rootNode.id}
                node={rootNode}
                siblings={tree}
                searchTerm={searchTerm}
                statusFilter={statusFilter}
                draggedId={draggedId}
                onDragStart={setDraggedId}
                onDropReorder={handleDropReorder}
                onAddChild={openAddChild}
                onEdit={openEdit}
                onToggleStatus={handleToggleStatus}
                onDelete={handleDelete}
              />
            ))
          )}
        </div>
      </div>
    </AdminShell>
  );
}
