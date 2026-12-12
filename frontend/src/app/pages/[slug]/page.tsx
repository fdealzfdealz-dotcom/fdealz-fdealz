import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SiteFooter } from "@/components/navigation/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { ContactFormCard } from "@/components/pages/ContactFormCard";
import { JsonLd } from "@/components/seo/JsonLd";
import { PageHero } from "@/components/ui/PageHero";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";
const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
).replace(/\/$/, "");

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
    excerpt:
      "India's trusted destination for certified electrical components and pro-grade audio accessories.",
    content:
      "FDealz (Factory Deals) supplies genuine electrical hardware, copper cables, modular switchgear, LED lighting, testing instruments, and gold-plated audio connectors across India.\n\nEvery product in our catalog is quality-checked, sourced from verified manufacturers, and shipped with a GST-compliant tax invoice.\n\nNeed bulk pricing for contractors, electricians, or system integrators? Reach out through our Contact page and our team will respond promptly.",
  },
  contact: {
    slug: "contact",
    title: "Contact Us",
    excerpt:
      "We're here to help with product selection, order tracking, GST invoicing, and bulk inquiries.",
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
    excerpt:
      "Answers to common questions about FDealz products, payments, GST invoices, and shipping.",
    content:
      "1. Do you provide a GST Invoice?\nYes. Every FDealz order includes a GST-compliant invoice.\n\n2. Are all electrical & audio products genuine?\nYes, we source directly from certified manufacturers and authorized distributors.\n\n3. Which payment methods are accepted?\nUPI, Credit/Debit Cards, NetBanking, and Wallets powered securely by Razorpay.\n\n4. How do I track my order?\nLog in to your Account Dashboard to view real-time shipment status and AWB tracking.",
  },
  privacy: {
    slug: "privacy",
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

  const fallback = DEFAULT_PAGES[slug === "privacy-policy" ? "privacy" : slug];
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
  const title = page?.metaTitle || page?.title || "Information";
  const description =
    page?.metaDescription ||
    page?.excerpt ||
    "Storefront policy and information page for FDealz.";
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
      {
        "@type": "ListItem",
        position: 2,
        name: page.title,
        item: `${SITE_URL}/pages/${page.slug}`,
      },
    ],
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <SiteHeader />
      <JsonLd data={breadcrumbSchema} />

      {slug === "about" ? (
        <main>
          {/* Premium Dark-Teal Hero Banner */}
          <section className="relative overflow-hidden bg-gradient-to-br from-[#031b23] via-[#06333f] to-[#0a4b56] text-white">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-cyan-400/15 blur-3xl"
            />
            <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
              <nav
                aria-label="Breadcrumb"
                className="mb-4 text-xs text-teal-200/80"
              >
                <Link href="/" className="hover:text-white">
                  Home
                </Link>
                <span className="mx-2">/</span>
                <span className="text-white">{page.title}</span>
              </nav>
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#45e8c7]">
                About FDealz · Factory Deals
              </p>
              <h1 className="mt-2 max-w-3xl text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Powering Homes, Studios &amp; Industry Across India
              </h1>
              <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-200">
                {page.excerpt ||
                  "India's trusted destination for certified electrical components, copper cabling, switchgear, and pro-grade audio accessories."}
              </p>

              <div className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-2xl border border-white/15 bg-white/5 p-4 backdrop-blur-sm">
                  <p className="text-xl font-extrabold text-[#45e8c7]">100%</p>
                  <p className="mt-0.5 text-xs text-slate-200">
                    Genuine Quality-Checked Stock
                  </p>
                </div>
                <div className="rounded-2xl border border-white/15 bg-white/5 p-4 backdrop-blur-sm">
                  <p className="text-xl font-extrabold text-[#45e8c7]">GST</p>
                  <p className="mt-0.5 text-xs text-slate-200">
                    Compliant Tax Invoices
                  </p>
                </div>
                <div className="rounded-2xl border border-white/15 bg-white/5 p-4 backdrop-blur-sm">
                  <p className="text-xl font-extrabold text-[#45e8c7]">
                    Pan-India
                  </p>
                  <p className="mt-0.5 text-xs text-slate-200">
                    Fast Trackable Dispatch
                  </p>
                </div>
                <div className="rounded-2xl border border-white/15 bg-white/5 p-4 backdrop-blur-sm">
                  <p className="text-xl font-extrabold text-[#45e8c7]">
                    B2B &amp; B2C
                  </p>
                  <p className="mt-0.5 text-xs text-slate-200">
                    Retail &amp; Contractor Pricing
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* Story + Product Pillars */}
          <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
            <div className="grid gap-8 lg:grid-cols-12">
              <div className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm lg:col-span-7">
                <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                  Who We Are
                </p>
                <h2 className="mt-1 text-2xl font-bold text-slate-900">
                  {page.title}
                </h2>
                <div className="mt-4 space-y-4 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                  {page.content}
                </div>
              </div>

              <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-7 shadow-sm lg:col-span-5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                  Core Catalog
                </p>
                <h3 className="text-lg font-bold text-slate-900">
                  What We Supply
                </h3>
                <div className="space-y-2.5 pt-1 text-xs">
                  <div className="rounded-xl border border-teal-100 bg-teal-50/60 p-3">
                    <p className="font-bold text-slate-900">
                      Audio Connectors &amp; Speaker Parts
                    </p>
                    <p className="mt-0.5 text-slate-600">
                      24K gold-plated banana plugs, terminals, and studio
                      interconnects.
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                    <p className="font-bold text-slate-900">
                      Copper Cables &amp; Industrial Wires
                    </p>
                    <p className="mt-0.5 text-slate-600">
                      Flame-retardant house wiring, audio cables, and heavy-duty
                      coils.
                    </p>
                  </div>
                  <div className="rounded-xl border border-teal-100 bg-teal-50/60 p-3">
                    <p className="font-bold text-slate-900">
                      Switchgear, MCBs &amp; Power Strips
                    </p>
                    <p className="mt-0.5 text-slate-600">
                      Circuit protection, modular switches, sockets, and surge
                      boards.
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
                    <p className="font-bold text-slate-900">
                      LED Lighting &amp; Testing Tools
                    </p>
                    <p className="mt-0.5 text-slate-600">
                      Digital clamp meters, multimeters, insulated pliers, and
                      luminaires.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            {/* Why Choose Us */}
            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-sm font-bold text-slate-900">
                  Verified Manufacturers
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Every SKU is sourced directly from trusted brands and
                  inspected before dispatch.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-sm font-bold text-slate-900">
                  GST-Ready Invoices
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Instant GST-compliant invoices for businesses, electricians,
                  and retail buyers.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-sm font-bold text-slate-900">
                  Secure Razorpay Checkout
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Pay safely via UPI, Credit/Debit Cards, NetBanking, or
                  supported wallets.
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <p className="text-sm font-bold text-slate-900">
                  Dedicated Trade Support
                </p>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  Need bulk quantities or project quotes? Our team responds
                  promptly.
                </p>
              </div>
            </div>

            {/* Bottom CTA */}
            <div className="mt-10 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-[#06333f] to-[#0a4b56] p-7 text-white shadow-md">
              <div>
                <h3 className="text-lg font-bold">
                  Ready to explore our live catalog?
                </h3>
                <p className="mt-1 text-xs text-teal-100">
                  Browse categories or reach out for contractor &amp; bulk order
                  pricing.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/categories"
                  className="rounded-full bg-[#3ee8c4] px-5 py-2 text-xs font-bold text-slate-950 transition hover:bg-[#5ef0d1]"
                >
                  Browse Categories →
                </Link>
                <Link
                  href="/pages/contact"
                  className="rounded-full border border-white/30 bg-white/10 px-5 py-2 text-xs font-semibold text-white transition hover:bg-white/20"
                >
                  Contact Us
                </Link>
              </div>
            </div>
          </section>
        </main>
      ) : slug === "contact" ? (
        <main>
          {/* Dark-Teal Contact Hero */}
          <section className="relative overflow-hidden bg-gradient-to-br from-[#031b23] via-[#06333f] to-[#0a4b56] text-white">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full bg-cyan-400/15 blur-3xl"
            />
            <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
              <nav
                aria-label="Breadcrumb"
                className="mb-3 text-xs text-teal-200/80"
              >
                <Link href="/" className="hover:text-white">
                  Home
                </Link>
                <span className="mx-2">/</span>
                <span className="text-white">{page.title}</span>
              </nav>
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#45e8c7]">
                Support &amp; Bulk Inquiries
              </p>
              <h1 className="mt-1.5 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                {page.title}
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-200">
                {page.excerpt ||
                  "We're here to help with product selection, order tracking, GST invoicing, and bulk inquiries."}
              </p>
            </div>
          </section>

          <section className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
            <div className="grid gap-8 lg:grid-cols-12">
              <div className="space-y-4 lg:col-span-5">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                    Customer Support Email
                  </p>
                  <p className="mt-1 text-sm font-bold text-slate-900">
                    fdealzfdealz@gmail.com
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Monday – Saturday, 9:30 AM – 6:30 PM IST
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                    Order &amp; Shipping Assistance
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    Include your Order Number (e.g.,{" "}
                    <span className="font-mono font-semibold text-slate-800">
                      FDZ-...
                    </span>
                    ) so our team can track your shipment or GST invoice faster.
                  </p>
                </div>

                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-teal-700">
                    Business &amp; Trade Enquiries
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    For bulk electrical hardware, audio connectors, or B2B GST
                    orders, share your required SKUs, quantity, and delivery PIN
                    code for a custom quote.
                  </p>
                </div>
              </div>

              <div className="lg:col-span-7">
                <ContactFormCard />
              </div>
            </div>
          </section>
        </main>
      ) : (
        <main>
          <PageHero
            eyebrow="Help & Info"
            title={page.title}
            description={page.excerpt}
            crumbs={[{ label: page.title }]}
          />
          <div className="mx-auto max-w-4xl px-4 py-10">
            <article className="card whitespace-pre-line p-6 text-[15px] leading-7 text-slate-700 sm:p-10">
              {page.content}
            </article>
          </div>
        </main>
      )}
      <SiteFooter />
    </div>
  );
}
