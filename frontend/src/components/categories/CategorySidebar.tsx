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
        className={`block rounded-lg px-3 py-1.5 text-sm transition ${
          isActive
            ? "bg-teal-700 font-semibold text-white"
            : "text-slate-700 hover:bg-teal-50 hover:text-teal-800"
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
    <aside className="card p-4">
      <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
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
