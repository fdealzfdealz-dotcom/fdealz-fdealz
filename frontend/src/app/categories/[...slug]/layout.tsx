import type { Metadata } from "next";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const path = slug.join("/");
  const canonical = `${SITE_URL}/categories/${path}`;

  try {
    const res = await fetch(`${API_BASE}/categories/by-path/${path}`, {
      next: { revalidate: 300 },
    });
    if (res.ok) {
      const json = await res.json();
      const cat = json?.data;
      if (cat) {
        const title = cat.metaTitle || `${cat.name} | Electrical Ecommerce`;
        const description =
          cat.metaDescription ||
          cat.description ||
          `Browse certified ${cat.name} products with technical specifications and pan-India delivery.`;
        return {
          title,
          description,
          alternates: { canonical },
          openGraph: {
            title,
            description,
            url: canonical,
            type: "website",
          },
        };
      }
    }
  } catch {
    // Fallback to slug-derived metadata when backend is unreachable during build/SSR
  }

  const fallbackName = slug[slug.length - 1]?.replace(/-/g, " ") || "Category";
  return {
    title: `${fallbackName} | Electrical Ecommerce`,
    description: `Browse ${fallbackName} electrical components and specifications.`,
    alternates: { canonical },
  };
}

export default function CategorySlugLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
