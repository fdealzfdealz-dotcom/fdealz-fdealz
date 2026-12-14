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

export default function AdminSettingsPage() {
  return (
    <AdminShell title="Store Settings">
      <StoreSettingsForm title="Store details" fields={STORE_FIELDS} />
    </AdminShell>
  );
}
