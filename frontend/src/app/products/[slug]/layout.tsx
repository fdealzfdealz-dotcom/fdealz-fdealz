import type { Metadata } from "next";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";
const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
).replace(/\/$/, "");

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const canonical = `${SITE_URL}/products/${slug}`;

  try {
    const res = await fetch(
      `${API_BASE}/products/${encodeURIComponent(slug)}`,
      {
        next: { revalidate: 120 },
      }
    );
    if (res.ok) {
      const json = await res.json();
      const product = json?.data;
      if (product) {
        const title = product.metaTitle || product.name;
        const description =
          product.metaDescription ||
          product.shortDescription ||
          `Buy ${product.name} online with verified specifications, GST invoice, and warranty.`;
        const primaryImg = product.images?.[0]?.url;
        return {
          title,
          description,
          alternates: { canonical },
          openGraph: {
            title,
            description,
            url: canonical,
            type: "website",
            ...(primaryImg
              ? {
                  images: [
                    {
                      url: primaryImg,
                      alt: product.images?.[0]?.altText || product.name,
                    },
                  ],
                }
              : {}),
          },
        };
      }
    }
  } catch {
    // Fallback to slug-derived metadata when backend is unreachable
  }

  const fallbackTitle = slug.replace(/-/g, " ");
  return {
    title: fallbackTitle,
    description: `Shop ${fallbackTitle} on FDealz.`,
    alternates: { canonical },
  };
}

export default function ProductSlugLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
