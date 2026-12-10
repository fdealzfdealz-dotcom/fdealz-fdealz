import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { JsonLd } from "@/components/seo/JsonLd";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/$/, "");

interface CmsPageData {
  id: string;
  title: string;
  slug: string;
  content: string;
  excerpt?: string | null;
  metaTitle?: string | null;
  metaDescription?: string | null;
  updatedAt?: string;
}

const DEFAULT_PAGES: Record<string, Omit<CmsPageData, "id">> = {
  about: {
    slug: "about",
    title: "About FDealz",
    excerpt: "India's trusted destination for certified electrical components and pro-grade audio accessories.",
    content:
      "FDealz (Factory Deals) supplies genuine electrical hardware, copper cables, modular switchgear, LED lighting, testing instruments, and gold-plated audio connectors across India.\n\nEvery product in our catalog is quality-checked, sourced from verified manufacturers, and shipped with a GST-compliant tax invoice.\n\nNeed bulk pricing for contractors, electricians, or system integrators? Reach out through our Contact page and our team will respond promptly.",
  },
  contact: {
    slug: "contact",
    title: "Contact Us",
    excerpt: "We're here to help with product selection, order tracking, GST invoicing, and bulk inquiries.",
    content:
      "Customer Support & Bulk Inquiries:\n• Email: fdealzfdealz@gmail.com\n• Support Hours: Monday – Saturday, 9:30 AM – 6:30 PM IST\n\nOrder & Shipping Assistance:\nPlease include your Order Number (e.g., FDZ-...) when writing to us so we can assist you faster.\n\nBusiness & Trade Enquiries:\nFor bulk electrical hardware, audio connectors, or B2B GST orders, email us your requirements and delivery PIN code for a custom quote.",
  },
  "shipping-policy": {
    slug: "shipping-policy",
    title: "Shipping Policy",
    excerpt: "Fast, trackable Pan-India shipping via trusted courier partners.",
    content:
      "Orders placed before 2:00 PM IST on business days are typically dispatched the same or next business day.\n\nDelivery Timelines:\n• Metro Cities: 2 – 4 business days\n• Rest of India: 4 – 7 business days\n\nLive tracking details are shared via email and available anytime in your Account Orders dashboard.",
  },
  "return-policy": {
    slug: "return-policy",
    title: "Returns & Refunds Policy",
    excerpt: "Hassle-free returns for damaged, defective, or incorrect items.",
    content:
      "We offer a straightforward return window for unused items in original packaging with all accessories intact.\n\nIf you receive a damaged, defective, or wrong item, please initiate a return request from your Account Dashboard or contact fdealzfdealz@gmail.com within 7 days of delivery.\n\nApproved refunds are processed back to your original payment method within 5 – 7 business days.",
  },
  faq: {
    slug: "faq",
    title: "Frequently Asked Questions",
    excerpt: "Answers to common questions about FDealz products, payments, GST invoices, and shipping.",
    content:
      "1. Do you provide a GST Invoice?\nYes. Every FDealz order includes a GST-compliant invoice.\n\n2. Are all electrical & audio products genuine?\nYes, we source directly from certified manufacturers and authorized distributors.\n\n3. Which payment methods are accepted?\nUPI, Credit/Debit Cards, NetBanking, and Wallets powered securely by Razorpay.\n\n4. How do I track my order?\nLog in to your Account Dashboard to view real-time shipment status and AWB tracking.",
  },
  "privacy-policy": {
    slug: "privacy-policy",
    title: "Privacy Policy",
    excerpt: "How FDealz protects your personal and payment information.",
    content:
      "FDealz respects your privacy. We collect only the information required to process your orders, deliver shipments, issue GST invoices, and provide customer support.\n\nAll online payments are processed securely through Razorpay's encrypted payment gateway; we never store your card or UPI credentials on our servers.",
  },
  terms: {
    slug: "terms",
    title: "Terms & Conditions",
    excerpt: "Terms governing use of the FDealz storefront and purchases.",
    content:
      "By placing an order on FDealz (fdealz.in), you agree to provide accurate shipping and billing details. Product specifications, images, and pricing are kept up to date; in rare cases of pricing or stock discrepancies, our team will notify you prior to dispatch.",
  },
};

async function fetchCmsPage(slug: string): Promise<CmsPageData | null> {
  try {
    const res = await fetch(`${API_BASE}/cms/${encodeURIComponent(slug)}`, {
      next: { revalidate: 120 },
    });
    if (res.ok) {
      const json = await res.json();
      if (json?.data) {
        return json.data as CmsPageData;
      }
    }
  } catch {
    // Fall back to built-in storefront pages below
  }

  const fallback = DEFAULT_PAGES[slug];
  if (!fallback) return null;
  return { id: `default-${slug}`, ...fallback };
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const page = await fetchCmsPage(slug);
  const title = page?.metaTitle || page?.title || "Information | Electrical Ecommerce";
  const description =
    page?.metaDescription ||
    page?.excerpt ||
    "Storefront policy and information page for Electrical Ecommerce.";
  const canonical = `${SITE_URL}/pages/${slug}`;

  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      type: "article",
    },
  };
}

export default async function CmsPolicyPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const page = await fetchCmsPage(slug);

  if (!page) {
    notFound();
  }

  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: page.title, item: `${SITE_URL}/pages/${page.slug}` },
    ],
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <SiteHeader />
      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
        <JsonLd data={breadcrumbSchema} />
        <nav aria-label="Breadcrumb" className="mb-6 text-xs text-slate-500">
          <Link href="/" className="hover:text-teal-700">
            Home
          </Link>
          <span className="mx-2">/</span>
          <span className="text-slate-800">{page.title}</span>
        </nav>

        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-10">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            {page.title}
          </h1>
          {page.excerpt && (
            <p className="mt-2 text-sm text-slate-500">{page.excerpt}</p>
          )}
          <div className="mt-6 space-y-4 whitespace-pre-line text-sm leading-relaxed text-slate-700">
            {page.content}
          </div>
        </article>
      </main>
    </div>
  );
}
