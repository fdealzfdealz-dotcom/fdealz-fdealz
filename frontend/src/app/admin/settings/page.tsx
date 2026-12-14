"use client";

import { AdminShell } from "@/components/admin/AdminShell";
import {
  StoreSettingsForm,
  type SettingField,
} from "@/components/admin/StoreSettingsForm";

const STORE_FIELDS: SettingField[] = [
  {
    key: "store_name",
    label: "Store name",
    group: "general",
    placeholder: "FDealz",
    hint: "Shown in browser tabs and search results.",
  },
  {
    key: "support_email",
    label: "Support email",
    group: "general",
    type: "email",
    placeholder: "fdealzfdealz@gmail.com",
    hint: "Shown in the footer and on the Contact page.",
  },
  {
    key: "support_phone",
    label: "Support phone",
    group: "general",
    type: "tel",
    placeholder: "+91 ...",
    hint: "Not shown on the store while this is blank.",
  },
  {
    key: "whatsapp_number",
    label: "WhatsApp number",
    group: "general",
    type: "tel",
    placeholder: "+91 98765 43210",
    hint: "For the WhatsApp chat button on the store. Leave blank to use the support phone; the button is hidden when both are blank.",
  },
  {
    key: "support_hours",
    label: "Support hours",
    group: "general",
    placeholder: "Monday – Saturday, 9:30 AM – 6:30 PM IST",
  },
];

const socialHint = "Shown as an icon in the footer. Leave blank to hide it.";

const SOCIAL_FIELDS: SettingField[] = [
  {
    key: "social_instagram",
    label: "Instagram",
    group: "general",
    type: "url",
    placeholder: "https://instagram.com/yourpage",
    hint: socialHint,
  },
  {
    key: "social_facebook",
    label: "Facebook",
    group: "general",
    type: "url",
    placeholder: "https://facebook.com/yourpage",
    hint: socialHint,
  },
  {
    key: "social_youtube",
    label: "YouTube",
    group: "general",
    type: "url",
    placeholder: "https://youtube.com/@yourchannel",
    hint: socialHint,
  },
  {
    key: "social_x",
    label: "X (Twitter)",
    group: "general",
    type: "url",
    placeholder: "https://x.com/yourhandle",
    hint: socialHint,
  },
  {
    key: "social_linkedin",
    label: "LinkedIn",
    group: "general",
    type: "url",
    placeholder: "https://linkedin.com/company/yourcompany",
    hint: socialHint,
  },
];

export default function AdminSettingsPage() {
  return (
    <AdminShell title="Store Settings">
      <StoreSettingsForm title="Store details" fields={STORE_FIELDS} />
      <div className="mt-6">
        <StoreSettingsForm title="Social media links" fields={SOCIAL_FIELDS} />
      </div>
    </AdminShell>
  );
}
