"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Container } from "@/components";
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

  function openCreateRoot() {
    setEditingCategory(null);
    setInitialParentId(null);
    setModalOpen(true);
  }

  function openAddChild(parent: CategoryTreeNode) {
    setEditingCategory(null);
    setInitialParentId(parent.id);
    setModalOpen(true);
  }

  function openEdit(category: CategoryTreeNode) {
    setEditingCategory(category);
    setInitialParentId(category.parentId);
    setModalOpen(true);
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
    <main className="min-h-screen bg-slate-50 p-6">
      <Container className="max-w-5xl space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div>
            <Link
              href="/admin"
              className="text-xs font-medium text-slate-500 hover:underline"
            >
              ← Back to Admin Portal
            </Link>
            <h1 className="mt-1 text-xl font-bold text-slate-900">
              Category Management
            </h1>
            <p className="text-sm text-slate-600">
              Unlimited-depth hierarchy with drag-and-drop reordering and cycle protection.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateRoot}
            className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            + Add Root Category
          </button>
        </div>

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
        </div>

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
      </Container>

      <CategoryFormModal
        isOpen={modalOpen}
        editingCategory={editingCategory}
        initialParentId={initialParentId}
        tree={tree}
        onClose={() => setModalOpen(false)}
        onSaved={loadTree}
      />
    </main>
  );
}
