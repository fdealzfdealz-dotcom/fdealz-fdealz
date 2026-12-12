import type { MetadataRoute } from "next";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";

async function fetchJson<T>(path: string): Promise<T | null> {
  try {
    const res = await fetch(`${API_BASE}${path}`, { next: { revalidate: 300 } });
    if (!res.ok) return null;
    const json = await res.json();
    return (json?.data ?? null) as T | null;
  } catch {
    return null;
  }
}

interface CategoryNode {
  fullPath: string;
  updatedAt?: string;
  children: CategoryNode[];
}

function flatten(nodes: CategoryNode[]): CategoryNode[] {
  return nodes.flatMap((node) => [node, ...flatten(node.children)]);
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${siteUrl}/`, lastModified: now, changeFrequency: "daily", priority: 1.0 },
    { url: `${siteUrl}/categories`, lastModified: now, changeFrequency: "weekly", priority: 0.9 },
    { url: `${siteUrl}/products`, lastModified: now, changeFrequency: "daily", priority: 0.9 },
    { url: `${siteUrl}/compare`, lastModified: now, changeFrequency: "weekly", priority: 0.5 },
  ];

  const [categories, productsData, cmsPages] = await Promise.all([
    fetchJson<CategoryNode[]>("/categories/tree"),
    fetchJson<{ items?: Array<{ slug: string; updatedAt?: string }> }>("/products?limit=100"),
    fetchJson<Array<{ slug: string; updatedAt?: string }>>("/cms"),
  ]);

  const categoryEntries: MetadataRoute.Sitemap = Array.isArray(categories)
    ? flatten(categories).map((cat) => ({
        url: `${siteUrl}/categories/${cat.fullPath}`,
        lastModified: cat.updatedAt ? new Date(cat.updatedAt) : now,
        changeFrequency: "weekly",
        priority: 0.8,
      }))
    : [];

  const productItems = productsData?.items ?? [];
  const productEntries: MetadataRoute.Sitemap = productItems.map((prod) => ({
    url: `${siteUrl}/products/${prod.slug}`,
    lastModified: prod.updatedAt ? new Date(prod.updatedAt) : now,
    changeFrequency: "daily",
    priority: 0.8,
  }));

  const cmsEntries: MetadataRoute.Sitemap = Array.isArray(cmsPages)
    ? cmsPages.map((page) => ({
        url: `${siteUrl}/pages/${page.slug}`,
        lastModified: page.updatedAt ? new Date(page.updatedAt) : now,
        changeFrequency: "monthly",
        priority: 0.6,
      }))
    : [
        "about",
        "contact",
        "privacy",
        "terms",
        "shipping-policy",
        "return-policy",
        "faq",
      ].map((slug) => ({
        url: `${siteUrl}/pages/${slug}`,
        lastModified: now,
        changeFrequency: "monthly" as const,
        priority: 0.6,
      }));

  return [...staticRoutes, ...categoryEntries, ...productEntries, ...cmsEntries];
}
