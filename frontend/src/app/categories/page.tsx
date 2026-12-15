"use client";

import { useEffect, useState } from "react";
import { Container } from "@/components";
import {
  CategoryCard,
  getCategoryImage,
} from "@/components/categories/CategoryCard";
import { CategorySidebar } from "@/components/categories/CategorySidebar";
import { SiteFooter } from "@/components/navigation/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { CardGridSkeleton } from "@/components/ui/Skeletons";
import { categoryService } from "@/services";
import type { CategoryTreeNode } from "@/types";

export default function CategoriesDirectoryPage() {
  const [tree, setTree] = useState<CategoryTreeNode[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    categoryService
      .getCustomerTree()
      .then((res) => setTree(res.data ?? []))
      .catch(() => setFailed(true))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="min-h-screen bg-slate-50">
      <SiteHeader />
      <main>
        <h1 className="sr-only">All Categories</h1>
        <Container className="max-w-7xl py-5">
          {loading ? (
            <CardGridSkeleton />
          ) : tree.length === 0 ? (
            <EmptyState
              title={
                failed ? "Categories couldn't be loaded" : "No categories yet"
              }
              description={
                failed
                  ? "Please refresh the page in a moment, or browse all products instead."
                  : "New categories are on the way. Browse all products in the meantime."
              }
              actionLabel="Browse Products"
              actionHref="/products"
            />
          ) : (
            <div className="grid gap-6 lg:grid-cols-[260px_1fr] lg:items-start">
              <div className="hidden lg:sticky lg:top-32 lg:max-h-[calc(100vh-9rem)] lg:self-start lg:overflow-y-auto lg:block">
                <CategorySidebar tree={tree} />
              </div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 xl:grid-cols-4">
                {tree.map((cat, idx) => (
                  <CategoryCard
                    key={cat.id}
                    href={`/categories/${cat.fullPath}`}
                    name={cat.name}
                    image={getCategoryImage(cat)}
                    productCount={cat.productCount}
                    highlighted={idx === 0}
                  />
                ))}
              </div>
            </div>
          )}
        </Container>
      </main>
      <SiteFooter />
    </div>
  );
}
