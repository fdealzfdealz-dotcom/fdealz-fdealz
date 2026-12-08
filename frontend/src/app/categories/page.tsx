"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Container } from "@/components";
import { CategorySidebar } from "@/components/categories/CategorySidebar";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { categoryService } from "@/services";
import type { CategoryTreeNode } from "@/types";

export default function CategoriesDirectoryPage() {
  const [tree, setTree] = useState<CategoryTreeNode[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    categoryService
      .getCustomerTree()
      .then((res) => setTree(res.data ?? []))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <Container className="max-w-6xl py-8">
        <h1 className="text-2xl font-bold text-slate-900">All Categories</h1>
        <p className="mt-1 text-sm text-slate-600">
          Browse our dynamically managed electrical & audio catalog hierarchy.
        </p>

        <div className="mt-6 grid gap-6 lg:grid-cols-[260px_1fr]">
          <CategorySidebar tree={tree} />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {loading ? (
              <p className="text-sm text-slate-500">Loading categories...</p>
            ) : tree.length === 0 ? (
              <p className="text-sm text-slate-500">No categories found.</p>
            ) : (
              tree.map((cat) => (
                <Link
                  key={cat.id}
                  href={`/categories/${cat.fullPath}`}
                  className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300"
                >
                  <h2 className="font-semibold text-slate-900">{cat.name}</h2>
                  {cat.description && (
                    <p className="mt-1 line-clamp-2 text-xs text-slate-600">
                      {cat.description}
                    </p>
                  )}
                  <p className="mt-3 text-xs font-medium text-blue-600">
                    {cat.children.length} subcategories →
                  </p>
                </Link>
              ))
            )}
          </div>
        </div>
      </Container>
    </div>
  );
}
