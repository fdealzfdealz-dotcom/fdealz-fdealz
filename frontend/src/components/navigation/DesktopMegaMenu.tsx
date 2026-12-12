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

/** How many main categories fit on one line at each screen width. */
function visibilityClass(index: number): string {
  if (index < 2) return "";
  return index < 4 ? "hidden lg:block" : "hidden xl:block";
}
const MAX_INLINE = 5;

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
      {tree.slice(0, MAX_INLINE).map((root, index) => {
        const isOpen = openRootId === root.id;
        return (
          <div
            key={root.id}
            className={`relative ${visibilityClass(index)}`}
            onMouseEnter={() => setOpenRootId(root.id)}
            onMouseLeave={() => setOpenRootId(null)}
          >
            <Link
              href={`/categories/${root.fullPath}`}
              className="inline-flex items-center gap-1 whitespace-nowrap py-2 text-sm font-medium text-slate-700 hover:text-slate-950"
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

      {tree.length > 2 && (
        <div
          className={`relative ${tree.length > MAX_INLINE ? "" : "xl:hidden"}`}
          onMouseEnter={() => setOpenRootId("all")}
          onMouseLeave={() => setOpenRootId(null)}
        >
          <Link
            href="/categories"
            className="inline-flex items-center gap-1 whitespace-nowrap py-2 text-sm font-medium text-teal-700 hover:text-teal-900"
          >
            All Categories
            <span className="text-[10px]">▾</span>
          </Link>
          {openRootId === "all" && (
            <ul className="absolute left-0 top-full z-40 max-h-[70vh] w-64 overflow-y-auto rounded-xl border border-slate-200 bg-white p-3 shadow-lg">
              {tree.map((root) => (
                <li key={root.id}>
                  <Link
                    href={`/categories/${root.fullPath}`}
                    className="block rounded px-2 py-1.5 text-sm text-slate-700 hover:bg-teal-50 hover:text-teal-700"
                  >
                    {root.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </nav>
  );
}
