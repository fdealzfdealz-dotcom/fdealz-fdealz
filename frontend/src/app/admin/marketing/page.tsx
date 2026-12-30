"use client";

import Link from "next/link";
import { useState } from "react";
import { AdminShell } from "@/components/admin/AdminShell";
import { BannerManager } from "@/components/admin/BannerManager";
import { CmsPageManager } from "@/components/admin/CmsPageManager";
import {
  StoreSettingsForm,
  type SettingField,
} from "@/components/admin/StoreSettingsForm";

const ANNOUNCEMENT_AND_HOMEPAGE_FIELDS: SettingField[] = [
  {
    key: "announcement_text",
    label: "Top announcement bar text",
    group: "homepage",
    placeholder:
      "Pan-India Delivery · Genuine Electrical & Audio Components · GST Invoice Included",
  },
  {
    key: "announcement_link",
    label: "Announcement bar link URL",
    group: "homepage",
    placeholder: "/products",
  },
  {
    key: "homepage_featured_heading",
    label: "Homepage featured section heading",
    group: "homepage",
    placeholder: "Featured Products",
  },
  {
    key: "homepage_show_promo",
    label: "Show promotional offer cards on the homepage",
    group: "homepage",
    type: "checkbox",
  },
];

const SEO_FIELDS: SettingField[] = [
  {
    key: "seo_default_title",
    label: "Default SEO title",
    group: "seo",
    placeholder: "FDealz — Electrical Components, Cables & Hardware",
  },
  {
    key: "seo_default_description",
    label: "Default meta description",
    group: "seo",
    type: "textarea",
    placeholder:
      "Professional electrical components, cables, and audio electronics delivered across India with GST invoice.",
  },
];

export default function AdminMarketingPage() {
  const [tab, setTab] = useState<"banners" | "pages" | "featured">("banners");

  return (
    <AdminShell title="Website Content & CMS">
      <div className="space-y-6">
        <div className="flex flex-wrap gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm">
          {[
            { id: "banners" as const, label: "Hero, Promo Banners, Announcement & SEO" },
            { id: "pages" as const, label: "About, FAQs & Policy Pages" },
            { id: "featured" as const, label: "Featured Sections, Contact & Social" },
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition ${
                tab === t.id
                  ? "bg-teal-700 text-white"
                  : "text-slate-700 hover:bg-slate-100"
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "banners" && (
          <div className="space-y-6">
            <BannerManager />
            <StoreSettingsForm
              title="Announcement Bar & Homepage Sections"
              fields={ANNOUNCEMENT_AND_HOMEPAGE_FIELDS}
            />
            <StoreSettingsForm title="Global SEO Settings" fields={SEO_FIELDS} />
          </div>
        )}

        {tab === "pages" && <CmsPageManager />}

        {tab === "featured" && (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              {
                title: "Featured Categories",
                desc: "Choose which categories appear in the Shop by Category showcase.",
                href: "/admin/categories",
                cta: "Manage Featured Categories",
              },
              {
                title: "Featured, Trending & New Arrivals",
                desc: "Toggle Featured, Trending, and New Arrival flags on any product.",
                href: "/admin/products",
                cta: "Manage Homepage Products",
              },
              {
                title: "Contact Details & Social Links",
                desc: "Update support email, phone, WhatsApp, business hours, and social URLs.",
                href: "/admin/settings",
                cta: "Manage Contact & Social",
              },
            ].map((card) => (
              <div
                key={card.title}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{card.title}</h3>
                  <p className="mt-1 text-xs text-slate-600">{card.desc}</p>
                </div>
                <Link
                  href={card.href}
                  className="mt-4 inline-flex w-fit rounded-lg bg-teal-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-teal-800"
                >
                  {card.cta} →
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminShell>
  );
}
