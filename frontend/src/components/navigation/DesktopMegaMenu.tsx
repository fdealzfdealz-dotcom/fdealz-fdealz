"use client";

import Link from "next/link";
import { useState } from "react";
import type { CategoryTreeNode } from "@/types";

function RecursiveSubmenu({
  nodes,
  depth = 1,
}: {
  nodes: CategoryTreeNode[];
  depth?: number;
}) {
  if (nodes.length === 0) return null;

  return (
    <ul className={depth === 1 ? "grid grid-cols-2 gap-4" : "mt-1.5 space-y-1 pl-3 border-l border-slate-200"}>
      {nodes.map((node) => (
        <li key={node.id}>
          <Link
            href={`/categories/${node.fullPath}`}
            className={
              depth === 1
                ? "block text-sm font-semibold text-slate-900 hover:text-teal-700"
                : "block text-xs text-slate-600 hover:text-teal-700"
            }
          >
            {node.name}
          </Link>
          {node.children.length > 0 && (
            <RecursiveSubmenu nodes={node.children} depth={depth + 1} />
          )}
        </li>
      ))}
    </ul>
  );
}

export function DesktopMegaMenu({
  tree,
}: {
  tree: CategoryTreeNode[];
}) {
  const [openRootId, setOpenRootId] = useState<string | null>(null);

  if (tree.length === 0) {
    return (
      <span className="text-xs text-slate-400">No categories published</span>
    );
  }

  return (
    <nav className="relative hidden items-center gap-5 md:flex">
      {tree.map((root) => {
        const isOpen = openRootId === root.id;
        return (
          <div
            key={root.id}
            className="relative"
            onMouseEnter={() => setOpenRootId(root.id)}
            onMouseLeave={() => setOpenRootId(null)}
          >
            <Link
              href={`/categories/${root.fullPath}`}
              className="inline-flex items-center gap-1 py-2 text-sm font-medium text-slate-700 hover:text-slate-950"
            >
              {root.name}
              {root.children.length > 0 && (
                <span className="text-[10px] text-slate-400">▾</span>
              )}
            </Link>

            {isOpen && root.children.length > 0 && (
              <div className="absolute left-0 top-full z-40 min-w-[420px] rounded-xl border border-slate-200 bg-white p-5 shadow-lg">
                <RecursiveSubmenu nodes={root.children} />
              </div>
            )}
          </div>
        );
      })}
    </nav>
  );
}
