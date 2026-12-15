"use client";

import { AdminShell } from "@/components/admin/AdminShell";
import { BannerManager } from "@/components/admin/BannerManager";
import {
  StoreSettingsForm,
  type SettingField,
} from "@/components/admin/StoreSettingsForm";

const HOMEPAGE_AND_SEO_FIELDS: SettingField[] = [
  {
    key: "seo_default_title",
    label: "Default SEO title",
    group: "seo",
    placeholder: "FDealz",
  },
  {
    key: "homepage_featured_heading",
    label: "Homepage featured section heading",
    group: "homepage",
    placeholder: "Featured Products",
  },
  {
    key: "seo_default_description",
    label: "Default meta description",
    group: "seo",
    type: "textarea",
    placeholder:
      "Professional electrical components, cables, and audio electronics.",
  },
  {
    key: "homepage_show_promo",
    label: "Show offer cards on the homepage",
    group: "homepage",
    type: "checkbox",
  },
];

export default function AdminMarketingPage() {
  return (
    <AdminShell title="Banners & SEO">
      <div className="space-y-6">
        <BannerManager />
        <StoreSettingsForm
          title="Homepage & SEO"
          fields={HOMEPAGE_AND_SEO_FIELDS}
        />
      </div>
    </AdminShell>
  );
}
