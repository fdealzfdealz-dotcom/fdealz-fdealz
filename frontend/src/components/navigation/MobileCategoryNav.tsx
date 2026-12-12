"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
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
    <div className="border-b border-slate-100 py-1 last:border-0">
      <div className="flex items-center justify-between">
        <Link
          href={`/categories/${node.fullPath}`}
          onClick={onNavigate}
          className="flex-1 py-2 text-sm font-medium text-slate-800 hover:text-teal-700"
        >
          {node.name}
        </Link>
        {hasChildren && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="flex h-9 w-9 items-center justify-center rounded-full text-base text-slate-500 hover:bg-slate-100"
            aria-expanded={expanded}
            aria-label={`${expanded ? "Collapse" : "Expand"} ${node.name}`}
          >
            {expanded ? "−" : "+"}
          </button>
        )}
      </div>

      {expanded && hasChildren && (
        <div className="space-y-1 border-l border-teal-100 pl-4">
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

/** Site menu for screens below `lg`, where the primary navigation is hidden. */
export function MobileCategoryNav({
  tree,
  links,
}: {
  tree: CategoryTreeNode[];
  links: Array<{ label: string; href: string }>;
}) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div className="lg:hidden">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-controls="mobile-site-menu"
        aria-label={open ? "Close menu" : "Open menu"}
        className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-50/90 text-slate-900 shadow-sm transition hover:bg-teal-50"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          className="h-5 w-5"
          aria-hidden="true"
        >
          {open ? (
            <path d="M18 6 6 18M6 6l12 12" />
          ) : (
            <path d="M4 7h16M4 12h16M4 17h16" />
          )}
        </svg>
      </button>

      {open && (
        <div
          id="mobile-site-menu"
          className="absolute left-0 right-0 top-full z-40 max-h-[calc(100vh-5rem)] overflow-y-auto border-b border-slate-200 bg-white px-5 py-4 shadow-xl"
        >
          <nav
            aria-label="Mobile navigation"
            className="grid grid-cols-2 gap-2"
          >
            {links.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                onClick={() => setOpen(false)}
                className="rounded-xl bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-800 transition hover:bg-teal-50 hover:text-teal-800"
              >
                {link.label}
              </Link>
            ))}
          </nav>

          {tree.length > 0 && (
            <div className="mt-5">
              <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                Shop by Category
              </p>
              <div className="mt-1">
                {tree.map((node) => (
                  <MobileCategoryBranch
                    key={node.id}
                    node={node}
                    onNavigate={() => setOpen(false)}
                  />
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
