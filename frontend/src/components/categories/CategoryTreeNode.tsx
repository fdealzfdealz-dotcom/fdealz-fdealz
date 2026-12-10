"use client";

import Link from "next/link";
import { useState, type DragEvent } from "react";
import {
  EyeIcon,
  PencilIcon,
  PlusIcon,
  PowerIcon,
  TrashIcon,
} from "@/components/admin/AdminActionIcons";
import type { CategoryTreeNode } from "@/types";

interface CategoryTreeRowProps {
  node: CategoryTreeNode;
  siblings: CategoryTreeNode[];
  depth?: number;
  searchTerm: string;
  statusFilter: "all" | "active" | "inactive";
  draggedId: string | null;
  onDragStart: (id: string) => void;
  onDropReorder: (draggedId: string, targetNode: CategoryTreeNode, siblings: CategoryTreeNode[]) => void;
  onAddChild: (parent: CategoryTreeNode) => void;
  onEdit: (category: CategoryTreeNode) => void;
  onToggleStatus: (category: CategoryTreeNode) => void;
  onDelete: (category: CategoryTreeNode) => void;
}

function matchesFilter(
  node: CategoryTreeNode,
  searchTerm: string,
  statusFilter: "all" | "active" | "inactive"
): boolean {
  const term = searchTerm.trim().toLowerCase();
  const selfMatchesSearch =
    !term ||
    node.name.toLowerCase().includes(term) ||
    node.slug.toLowerCase().includes(term);
  const selfMatchesStatus =
    statusFilter === "all" ||
    (statusFilter === "active" ? node.isActive : !node.isActive);

  if (selfMatchesSearch && selfMatchesStatus) {
    return true;
  }

  return node.children.some((child) =>
    matchesFilter(child, searchTerm, statusFilter)
  );
}

/**
 * Recursive category tree item supporting arbitrary nesting depth.
 */
export function CategoryTreeRow({
  node,
  siblings,
  depth = 0,
  searchTerm,
  statusFilter,
  draggedId,
  onDragStart,
  onDropReorder,
  onAddChild,
  onEdit,
  onToggleStatus,
  onDelete,
}: CategoryTreeRowProps) {
  const [expanded, setExpanded] = useState(true);
  const [isDragOver, setIsDragOver] = useState(false);

  if (!matchesFilter(node, searchTerm, statusFilter)) {
    return null;
  }

  const hasChildren = node.children.length > 0;
  const isMainCategory = depth === 0;

  function handleDragStart(e: DragEvent<HTMLDivElement>) {
    e.stopPropagation();
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("text/plain", node.id);
    onDragStart(node.id);
  }

  function handleDragOver(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    if (draggedId && draggedId !== node.id) {
      setIsDragOver(true);
    }
  }

  function handleDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    const sourceId = draggedId ?? e.dataTransfer.getData("text/plain");
    if (sourceId && sourceId !== node.id) {
      onDropReorder(sourceId, node, siblings);
    }
  }

  return (
    <div className="select-none">
      <div
        draggable
        onDragStart={handleDragStart}
        onDragOver={handleDragOver}
        onDragLeave={() => setIsDragOver(false)}
        onDrop={handleDrop}
        className={`flex flex-wrap items-center justify-between gap-2 rounded-lg border px-3.5 py-2.5 text-sm transition ${
          isDragOver
            ? "border-teal-600 bg-teal-50"
            : isMainCategory
            ? "border-slate-200 border-l-4 border-l-teal-700 bg-white shadow-sm hover:bg-slate-50/70"
            : "border-slate-200 bg-slate-50/70 hover:bg-slate-100/70"
        }`}
      >
        <div className="flex items-center gap-2.5">
          <span
            className="cursor-grab text-slate-400 hover:text-slate-600"
            title="Drag to reorder or move"
          >
            ⋮⋮
          </span>

          {hasChildren ? (
            <button
              type="button"
              onClick={() => setExpanded((prev) => !prev)}
              className="flex h-5 w-5 items-center justify-center rounded text-xs text-slate-600 hover:bg-slate-200"
              aria-label={expanded ? "Collapse" : "Expand"}
            >
              {expanded ? "▾" : "▸"}
            </button>
          ) : (
            <span className="inline-block w-5 text-center text-xs text-slate-300">
              •
            </span>
          )}

          {node.image ? (
            <img
              src={node.image}
              alt={node.name}
              className="h-7 w-7 rounded object-cover"
            />
          ) : (
            <div className="flex h-7 w-7 items-center justify-center rounded bg-slate-100 text-xs font-medium text-slate-500">
              {node.name.slice(0, 1).toUpperCase()}
            </div>
          )}

          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={
                  isMainCategory
                    ? "font-bold text-slate-950"
                    : "font-medium text-slate-800"
                }
              >
                {node.name}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${
                  isMainCategory
                    ? "border border-teal-200 bg-teal-50 text-teal-800"
                    : "border border-slate-200 bg-white text-slate-600"
                }`}
              >
                {isMainCategory ? "Main Category" : "Subcategory"}
              </span>
              {isMainCategory && (
                <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                  {node.children.length}{" "}
                  {node.children.length === 1 ? "Subcategory" : "Subcategories"}
                </span>
              )}
              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-xs text-slate-600">
                /{node.fullPath}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                  node.isActive
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-700"
                }`}
              >
                {node.isActive ? "Active" : "Disabled"}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <Link
            href={`/categories/${node.fullPath}`}
            target="_blank"
            aria-label="View on Storefront"
            title="View on Storefront"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-teal-200 bg-teal-50 text-teal-800 transition hover:bg-teal-100"
          >
            <EyeIcon />
          </Link>
          <button
            type="button"
            onClick={() => onAddChild(node)}
            aria-label="Add Child Category"
            title="Add Child Category"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition hover:bg-slate-100"
          >
            <PlusIcon />
          </button>
          <button
            type="button"
            onClick={() => onEdit(node)}
            aria-label="Edit Category"
            title="Edit Category"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 text-slate-700 transition hover:bg-slate-100"
          >
            <PencilIcon />
          </button>
          <button
            type="button"
            onClick={() => onToggleStatus(node)}
            aria-label={node.isActive ? "Disable Category" : "Enable Category"}
            title={node.isActive ? "Disable Category" : "Enable Category"}
            className={`flex h-8 w-8 items-center justify-center rounded-lg border transition ${
              node.isActive
                ? "border-amber-200 bg-amber-50 text-amber-700 hover:bg-amber-100"
                : "border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
            }`}
          >
            <PowerIcon />
          </button>
          <button
            type="button"
            onClick={() => onDelete(node)}
            aria-label="Delete Category"
            title="Delete Category"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-red-200 bg-red-50/70 text-red-600 transition hover:bg-red-100"
          >
            <TrashIcon />
          </button>
        </div>
      </div>

      {expanded && hasChildren && (
        <div className="ml-6 mt-1.5 space-y-1.5 border-l-2 border-teal-200 pl-3.5">
          {node.children.map((child) => (
            <CategoryTreeRow
              key={child.id}
              node={child}
              siblings={node.children}
              depth={depth + 1}
              searchTerm={searchTerm}
              statusFilter={statusFilter}
              draggedId={draggedId}
              onDragStart={onDragStart}
              onDropReorder={onDropReorder}
              onAddChild={onAddChild}
              onEdit={onEdit}
              onToggleStatus={onToggleStatus}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  );
}
