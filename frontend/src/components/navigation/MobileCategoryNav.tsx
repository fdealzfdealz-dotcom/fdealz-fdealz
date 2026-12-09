"use client";

import Link from "next/link";
import { useState } from "react";
import type { CategoryTreeNode } from "@/types";

function MobileCategoryBranch({
  node,
  onNavigate,
}: {
  node: CategoryTreeNode;
  onNavigate: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const hasChildren = node.children.length > 0;

  return (
    <div className="border-b border-slate-100 py-2">
      <div className="flex items-center justify-between">
        <Link
          href={`/categories/${node.fullPath}`}
          onClick={onNavigate}
          className="text-sm font-medium text-slate-800 hover:text-teal-700"
        >
          {node.name}
        </Link>
        {hasChildren && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="rounded px-2 py-0.5 text-xs text-slate-500 hover:bg-slate-100"
            aria-label={expanded ? "Collapse" : "Expand"}
          >
            {expanded ? "−" : "+"}
          </button>
        )}
      </div>

      {expanded && hasChildren && (
        <div className="mt-1.5 space-y-1 pl-4">
          {node.children.map((child) => (
            <MobileCategoryBranch
              key={child.id}
              node={child}
              onNavigate={onNavigate}
            />
          ))}
        </div>
      )}
    </div>
  );
}

export function MobileCategoryNav({ tree }: { tree: CategoryTreeNode[] }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        className="rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700"
      >
        {open ? "Close Menu" : "Categories"}
      </button>

      {open && (
        <div className="absolute left-0 right-0 top-full z-40 border-b border-slate-200 bg-white px-6 py-4 shadow-md">
          {tree.length === 0 ? (
            <p className="text-xs text-slate-500">No categories available.</p>
          ) : (
            tree.map((node) => (
              <MobileCategoryBranch
                key={node.id}
                node={node}
                onNavigate={() => setOpen(false)}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}
