import Link from "next/link";
import { JsonLd } from "@/components/seo/JsonLd";
import type { CategoryBreadcrumb } from "@/types";

export function CategoryBreadcrumbs({
  breadcrumbs,
}: {
  breadcrumbs: CategoryBreadcrumb[];
}) {
  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
  ).replace(/\/$/, "");
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
      {
        "@type": "ListItem",
        position: 2,
        name: "Categories",
        item: `${siteUrl}/categories`,
      },
      ...breadcrumbs.map((crumb, idx) => ({
        "@type": "ListItem",
        position: idx + 3,
        name: crumb.name,
        item: `${siteUrl}/categories/${crumb.fullPath}`,
      })),
    ],
  };

  return (
    <nav
      aria-label="Breadcrumb"
      className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500"
    >
      <JsonLd data={breadcrumbSchema} />
      <Link href="/" className="hover:text-teal-700">
        Home
      </Link>
      <span>/</span>
      <Link href="/categories" className="hover:text-teal-700">
        Categories
      </Link>
      {breadcrumbs.map((crumb, idx) => {
        const isLast = idx === breadcrumbs.length - 1;
        return (
          <span key={crumb.id} className="flex items-center gap-1.5">
            <span>/</span>
            {isLast ? (
              <span className="font-medium text-slate-800">{crumb.name}</span>
            ) : (
              <Link
                href={`/categories/${crumb.fullPath}`}
                className="hover:text-teal-700"
              >
                {crumb.name}
              </Link>
            )}
          </span>
        );
      })}
    </nav>
  );
}
