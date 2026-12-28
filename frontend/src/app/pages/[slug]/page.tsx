import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/Container";
import { SiteFooter } from "@/components/navigation/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { ContactChannels, ContactHero } from "@/components/pages/ContactShowcase";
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
      "Customer Support & Bulk Inquiries:\n• Email: fdealzfdealz@gmail.com\n• Support Hours: Monday – Saturday, 9:30 AM – 6:30 PM IST\n\nOrder & Shipping Assistance:\nPlease include your Order Number (e.g., ORD-001) when writing to us so we can assist you faster.\n\nBusiness & Trade Enquiries:\nFor bulk electrical hardware, audio connectors, or B2B GST orders, email us your requirements and delivery PIN code for a custom quote.",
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
    excerpt: "Hassle-free 7-day returns and refunds for damaged, defective, or incorrect items.",
    content:
      "1. 7-Day Return Eligibility\nWe offer a straightforward 7-day return window from the date of delivery for items that arrive damaged, defective, dead-on-arrival (DOA), or different from what you ordered.\n\n2. Condition Requirements\nReturned products must be unused, uninstalled, and in their original manufacturer packaging with all accessories, manuals, cables, tags, and the GST invoice intact.\n\n3. Non-Returnable Items\n• Items physically damaged due to improper installation, wrong voltage, or misuse\n• Cut-to-length wires, cables, or custom-configured orders\n• Opened consumables (thermal paste, solder wire, flux, batteries) unless defective on arrival\n\n4. How to Initiate a Return\nLog in to your Account Dashboard -> Orders -> Select the delivered order and submit a Return Request with a brief reason (and photos for damaged/wrong items), or email fdealzfdealz@gmail.com with your Order Number.\n\n5. Pickup, Inspection & Replacement\nOnce approved, we arrange a reverse pickup (or share return instructions). After our warehouse team inspects the returned item, we process a replacement or refund.\n\n6. Refund Timeline\n• Online Payments (UPI, Cards, NetBanking, Wallets): Refunded to the original payment source via Razorpay within 5 – 7 business days after inspection.\n• Cash on Delivery (COD) Orders: Refunded via bank transfer (NEFT/IMPS/UPI) after verifying your account details.\n\n7. Need Help?\nFor return or refund questions, write to fdealzfdealz@gmail.com (Monday – Saturday, 9:30 AM – 6:30 PM IST).",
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
    excerpt: "How FDealz collects, uses, and protects your personal and payment information.",
    content:
      "1. Information We Collect\nWe collect only the information needed to fulfill your orders and support your account — including your name, email address, phone number, shipping and billing addresses, GSTIN (when provided for B2B tax invoices), and order/return history.\n\n2. How We Use Your Information\n• Processing, packing, and delivering orders across India\n• Generating GST-compliant tax invoices and order receipts\n• Sending order confirmations, AWB tracking updates, and support responses\n• Preventing fraud and maintaining platform security\n\n3. Payment Security\nAll online payments (UPI, Credit/Debit Cards, NetBanking, and Wallets) are processed securely through Razorpay's encrypted PCI-DSS compliant gateway. FDealz never stores your card numbers, CVV, or UPI PINs on our servers.\n\n4. Data Sharing & Courier Partners\nWe share only the minimum required delivery details (name, shipping address, phone number) with our courier and logistics partners to complete shipment. We never sell, rent, or trade your personal information to third-party marketers.\n\n5. Cookies & Session Storage\nEssential cookies and browser storage are used strictly to keep your shopping cart, wishlist, product comparison, and signed-in session active.\n\n6. Data Retention & Security\nWe retain order and tax-invoice records as required by Indian GST and accounting regulations, and apply industry-standard encryption and access controls to protect your account data.\n\n7. Your Rights & Contact\nYou may view, update, or remove your saved profile details and addresses anytime from your Account Dashboard, or contact fdealzfdealz@gmail.com for any privacy or data requests.",
  },
  terms: {
    slug: "terms",
    title: "Terms & Conditions",
    excerpt: "Terms governing use of the FDealz storefront, orders, pricing, GST invoices, and warranties.",
    content:
      "1. Acceptance of Terms\nBy accessing or placing an order on FDealz (fdealz.in), you agree to be bound by these Terms & Conditions along with our Shipping, Returns & Refunds, and Privacy policies.\n\n2. Account & Order Accuracy\nYou agree to provide accurate contact, shipping, and billing information (including valid GSTIN details if requesting a B2B tax invoice). FDealz is not responsible for delivery delays or failed deliveries caused by incorrect addresses or unreachable phone numbers.\n\n3. Product Specifications, Stock & Pricing\nAll prices are listed in Indian Rupees (INR) inclusive/exclusive of applicable GST as shown at checkout. While we strive to keep technical specifications, images, and pricing accurate, in rare cases of typographical errors or sudden stock unavailability, our team will notify you before dispatch so you may confirm or cancel for a full refund.\n\n4. Payments & GST Invoices\nOrders may be paid online via Razorpay (UPI, Credit/Debit Cards, NetBanking, Wallets) or Cash on Delivery where eligible. A GST-compliant tax invoice is generated for every fulfilled order.\n\n5. Shipping, Delivery & Risk of Loss\nOrders are dispatched from our fulfillment center across India via trusted courier partners. Delivery timelines are estimates and may vary due to regional, weather, or courier conditions.\n\n6. Returns, Replacements & Warranties\nUnused items in original packaging are eligible for return within 7 days of delivery if damaged, defective, or incorrect, subject to our Returns & Refunds Policy. Manufacturer warranties apply as stated on the respective product page.\n\n7. Electrical Safety & Limitation of Liability\nComputer hardware, electrical components, power supplies, and audio accessories must be installed and operated within their rated voltage, current, and thermal limits by qualified personnel. FDealz is not liable for indirect or consequential damages arising from improper installation or misuse.\n\n8. Governing Law & Contact\nThese Terms are governed by the laws of India. For any questions or support, please email fdealzfdealz@gmail.com.",
  },
};

const SLUG_ALIASES: Record<string, string> = {
  "privacy-policy": "privacy",
  "terms-and-conditions": "terms",
  returns: "return-policy",
};

async function fetchCmsPage(slug: string): Promise<CmsPageData | null> {
  const normalizedSlug = SLUG_ALIASES[slug] ?? slug;
  const fallback = DEFAULT_PAGES[normalizedSlug];

  try {
    const res = await fetch(`${API_BASE}/cms/${encodeURIComponent(normalizedSlug)}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const json = await res.json();
      if (json?.data) {
        const cms = json.data as CmsPageData;
        if (!cms.content?.trim() && fallback) {
          return { ...cms, content: fallback.content, excerpt: cms.excerpt || fallback.excerpt };
        }
        return cms;
      }
    }
  } catch {
    // Fall back to built-in storefront pages below
  }

  if (!fallback) return null;
  return { id: `default-${normalizedSlug}`, ...fallback };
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
        <main className="pb-10 pt-5">
          <Container className="max-w-7xl space-y-6">
            {/* Premium Hero Banner matching navbar width */}
            <section className="relative overflow-hidden rounded-3xl border border-teal-900/20 bg-gradient-to-br from-[#031d25] via-[#06333f] to-[#0a4b56] p-6 text-white shadow-xl sm:p-9 lg:p-10">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-[#3ee8c4]/15 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-24 left-1/3 h-64 w-64 rounded-full bg-teal-400/10 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 opacity-[0.06] [background-image:radial-gradient(rgba(255,255,255,0.9)_1px,transparent_1px)] [background-size:20px_20px]"
              />

              <div className="relative z-10 grid items-center gap-8 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <nav
                    aria-label="Breadcrumb"
                    className="flex items-center gap-2 text-xs text-teal-200/80"
                  >
                    <Link href="/" className="transition hover:text-white">
                      Home
                    </Link>
                    <span aria-hidden="true">/</span>
                    <span className="font-medium text-white">{page.title}</span>
                  </nav>

                  <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[#3ee8c4]/30 bg-[#3ee8c4]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#5ef0d1]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#3ee8c4]" />
                    Certified Electrical &amp; Audio Supply
                  </div>

                  <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-white sm:text-3xl lg:text-4xl">
                    {page.title}
                  </h1>
                  <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-200 sm:text-base">
                    {page.excerpt}
                  </p>

                  <div className="mt-6 flex flex-wrap gap-3">
                    <Link
                      href="/products"
                      className="inline-flex items-center gap-2 rounded-full bg-[#3ee8c4] px-5 py-2.5 text-xs font-bold text-slate-950 shadow-lg shadow-teal-950/30 transition hover:bg-[#5ef0d1]"
                    >
                      Explore Live Catalog
                      <span aria-hidden="true">→</span>
                    </Link>
                    <Link
                      href="/pages/contact"
                      className="inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/10 px-5 py-2.5 text-xs font-semibold text-white backdrop-blur-sm transition hover:bg-white/20"
                    >
                      Request Bulk Quote
                    </Link>
                  </div>
                </div>

                {/* 2x2 Trust Metrics */}
                <div className="grid grid-cols-2 gap-3 lg:col-span-5">
                  {[
                    {
                      value: "100%",
                      label: "Genuine Stock",
                      sub: "Verified & quality-checked",
                    },
                    {
                      value: "GST",
                      label: "Tax Invoices",
                      sub: "Compliant B2B & retail billing",
                    },
                    {
                      value: "Pan-India",
                      label: "Fast Dispatch",
                      sub: "Trackable courier delivery",
                    },
                    {
                      value: "B2B & B2C",
                      label: "Trade Pricing",
                      sub: "Retail & contractor orders",
                    },
                  ].map((stat) => (
                    <div
                      key={stat.label}
                      className="rounded-2xl border border-white/15 bg-white/[0.07] p-4 backdrop-blur-md transition hover:border-[#3ee8c4]/40 hover:bg-white/[0.11]"
                    >
                      <p className="text-xl font-extrabold tracking-tight text-[#3ee8c4]">
                        {stat.value}
                      </p>
                      <p className="mt-1 text-xs font-semibold text-white">
                        {stat.label}
                      </p>
                      <p className="mt-0.5 text-[11px] text-teal-100/75">
                        {stat.sub}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Story + Core Catalog */}
            <section className="grid gap-6 lg:grid-cols-12">
              <div className="flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8 lg:col-span-7">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-teal-700">
                    Who We Are
                  </p>
                  <h2 className="mt-1.5 text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                    Built for Reliability, Precision &amp; Trade Trust
                  </h2>
                  <div className="mt-4 space-y-4 whitespace-pre-line text-sm leading-relaxed text-slate-600">
                    {page.content}
                  </div>
                </div>

                <div className="mt-6 grid grid-cols-3 gap-3 border-t border-slate-100 pt-5 text-center sm:text-left">
                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      Factory-Direct
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Sourced from verified brands
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      Quality Inspected
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Tested before every dispatch
                    </p>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      Dedicated Support
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500">
                      Mon – Sat, 9:30 AM – 6:30 PM
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm sm:p-8 lg:col-span-5">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-teal-700">
                      Core Catalog
                    </p>
                    <h3 className="mt-1 text-lg font-bold text-slate-900">
                      What We Supply
                    </h3>
                  </div>
                  <Link
                    href="/categories"
                    className="text-xs font-semibold text-teal-700 transition hover:text-teal-900"
                  >
                    View all →
                  </Link>
                </div>

                <div className="mt-4 space-y-3 text-xs">
                  {[
                    {
                      title: "Audio Connectors & Speaker Parts",
                      desc: "24K gold-plated banana plugs, terminals, and studio interconnects.",
                      accent: "border-teal-100 bg-teal-50/60",
                      icon: (
                        <path d="M12 3v18M8 7v10M16 7v10M4 10v4M20 10v4" />
                      ),
                    },
                    {
                      title: "Copper Cables & Industrial Wires",
                      desc: "Flame-retardant house wiring, audio cables, and heavy-duty coils.",
                      accent: "border-slate-200/80 bg-slate-50/80",
                      icon: (
                        <path d="M4 17c4-8 12-8 16 0M6 12c3-5 9-5 12 0" />
                      ),
                    },
                    {
                      title: "Switchgear, MCBs & Power Strips",
                      desc: "Circuit protection, modular switches, sockets, and surge boards.",
                      accent: "border-teal-100 bg-teal-50/60",
                      icon: (
                        <path d="M13 2 4 14h7l-1 8 10-12h-7l0-8z" />
                      ),
                    },
                    {
                      title: "LED Lighting & Testing Tools",
                      desc: "Digital clamp meters, multimeters, insulated pliers, and luminaires.",
                      accent: "border-slate-200/80 bg-slate-50/80",
                      icon: (
                        <path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.3h6c0-1 .4-1.8 1-2.3A7 7 0 0 0 12 2z" />
                      ),
                    },
                  ].map((item) => (
                    <div
                      key={item.title}
                      className={`flex items-start gap-3 rounded-xl border p-3.5 transition hover:border-teal-300 ${item.accent}`}
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-teal-700 shadow-xs ring-1 ring-slate-200/70">
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.9"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="h-4 w-4"
                          aria-hidden="true"
                        >
                          {item.icon}
                        </svg>
                      </span>
                      <div>
                        <p className="font-bold text-slate-900">{item.title}</p>
                        <p className="mt-0.5 leading-relaxed text-slate-600">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Why Choose Us */}
            <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {[
                {
                  title: "Verified Manufacturers",
                  desc: "Every SKU is sourced directly from trusted brands and inspected before dispatch.",
                  icon: (
                    <path d="M12 2l7 4v6c0 5-3.5 9.3-7 10-3.5-.7-7-5-7-10V6l7-4z" />
                  ),
                },
                {
                  title: "GST-Ready Invoices",
                  desc: "Instant GST-compliant invoices for businesses, electricians, and retail buyers.",
                  icon: (
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 13h8M8 17h5" />
                  ),
                },
                {
                  title: "Secure Razorpay Checkout",
                  desc: "Pay safely via UPI, Credit/Debit Cards, NetBanking, or supported wallets.",
                  icon: (
                    <path d="M3 10h18M5 6h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" />
                  ),
                },
                {
                  title: "Dedicated Trade Support",
                  desc: "Need bulk quantities or project quotes? Our team responds promptly.",
                  icon: (
                    <path d="M4 12a8 8 0 0 1 16 0v5a2 2 0 0 1-2 2h-2v-6h4M4 12v5a2 2 0 0 0 2 2h2v-6H4" />
                  ),
                },
              ].map((pillar) => (
                <div
                  key={pillar.title}
                  className="group rounded-2xl border border-slate-200/90 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-teal-300 hover:shadow-md"
                >
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-700 ring-1 ring-teal-200/70 transition group-hover:bg-teal-700 group-hover:text-white">
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="h-4 w-4"
                      aria-hidden="true"
                    >
                      {pillar.icon}
                    </svg>
                  </span>
                  <p className="mt-3 text-sm font-bold text-slate-900">
                    {pillar.title}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {pillar.desc}
                  </p>
                </div>
              ))}
            </section>

            {/* Bottom CTA */}
            <section className="flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-gradient-to-r from-[#04242d] via-[#06333f] to-[#0a4b56] p-7 text-white shadow-lg">
              <div>
                <h3 className="text-lg font-bold">
                  Ready to explore our live catalog?
                </h3>
                <p className="mt-1 text-xs text-teal-100/90">
                  Browse categories or reach out for contractor &amp; bulk order
                  pricing.
                </p>
              </div>
              <div className="flex flex-wrap gap-3">
                <Link
                  href="/categories"
                  className="rounded-full bg-[#3ee8c4] px-5 py-2.5 text-xs font-bold text-slate-950 transition hover:bg-[#5ef0d1]"
                >
                  Browse Categories →
                </Link>
                <Link
                  href="/pages/contact"
                  className="rounded-full border border-white/30 bg-white/10 px-5 py-2.5 text-xs font-semibold text-white transition hover:bg-white/20"
                >
                  Contact Us
                </Link>
              </div>
            </section>
          </Container>
        </main>
      ) : slug === "contact" ? (
        <main className="pb-8 pt-3">
          <Container className="max-w-7xl space-y-5">
            <div className="grid items-stretch gap-5 lg:grid-cols-12">
              <div className="lg:col-span-5">
                <ContactHero />
              </div>
              <div className="lg:col-span-7">
                <ContactFormCard />
              </div>
            </div>

            <ContactChannels />

            {/* Quick help */}
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                {
                  href: "/dashboard",
                  title: "Track an order",
                  text: "See live shipment status and AWB tracking in your account.",
                },
                {
                  href: "/pages/return-policy",
                  title: "Returns & refunds",
                  text: "Start a return for damaged, defective or wrong items.",
                },
                {
                  href: "/pages/faq",
                  title: "FAQs",
                  text: "Quick answers on GST invoices, payments and delivery.",
                },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  data-reveal
                  className="card-glow group rounded-2xl border border-slate-200 bg-white p-5 hover:-translate-y-1 hover:border-teal-400/60"
                >
                  <p className="flex items-center justify-between text-sm font-bold text-slate-900 group-hover:text-teal-800">
                    {item.title}
                    <span
                      aria-hidden="true"
                      className="text-teal-700 transition group-hover:translate-x-1"
                    >
                      →
                    </span>
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {item.text}
                  </p>
                </Link>
              ))}
            </div>
          </Container>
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
