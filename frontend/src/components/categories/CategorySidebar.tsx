"use client";

import Link from "next/link";
import type { CategoryTreeNode } from "@/types";

function SidebarBranch({
  node,
  activeSlug,
}: {
  node: CategoryTreeNode;
  activeSlug?: string;
}) {
  const isActive = node.slug === activeSlug;
  return (
    <li>
      <Link
        href={`/categories/${node.fullPath}`}
        className={`block rounded px-2 py-1 text-sm ${
          isActive
            ? "bg-slate-900 font-medium text-white"
            : "text-slate-700 hover:bg-slate-100"
        }`}
      >
        {node.name}
      </Link>
      {node.children.length > 0 && (
        <ul className="ml-3 mt-1 space-y-1 border-l border-slate-200 pl-2">
          {node.children.map((child) => (
            <SidebarBranch
              key={child.id}
              node={child}
              activeSlug={activeSlug}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

export function CategorySidebar({
  tree,
  activeSlug,
}: {
  tree: CategoryTreeNode[];
  activeSlug?: string;
}) {
  return (
    <aside className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
      <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
        Categories
      </h2>
      <ul className="mt-3 space-y-1">
        {tree.map((node) => (
          <SidebarBranch key={node.id} node={node} activeSlug={activeSlug} />
        ))}
      </ul>
    </aside>
  );
}
