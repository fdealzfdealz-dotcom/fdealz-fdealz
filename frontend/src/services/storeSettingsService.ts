import type { ApiResponse } from "@/types";
import { apiRequest } from "./apiClient";

export const DEFAULT_STORE_SETTINGS = {
  supportEmail: "fdealzfdealz@gmail.com",
  supportPhone: "+91 98490 12345",
  /** WhatsApp chat number; the support phone when not set separately. */
  whatsappNumber: "+91 98490 12345",
  supportHours: "Monday – Saturday, 9:30 AM – 6:30 PM IST",
  featuredHeading: "Featured Products",
  announcementText:
    "Pan-India Delivery · Genuine Electrical & Audio Components · GST Invoice Included",
  announcementLink: "/products",
  showPromo: true,
  featuredCategoryIds: [] as string[],
  trendyCategoryIds: [] as string[],
  categoryExtras: {} as Record<string, { banner?: string; icon?: string }>,
  /** Footer social links; blank ones are not shown. */
  social: {
    instagram: "",
    facebook: "",
    youtube: "",
    x: "",
    linkedin: "",
  },
};

/** Only http(s) links are used, so a saved value can never run script. */
function webUrl(value: unknown): string {
  const text = settingText(value);
  return /^https?:\/\/\S+$/i.test(text) ? text : "";
}

export type StoreSettings = typeof DEFAULT_STORE_SETTINGS;

/** Settings are stored as plain values or, by older screens, as { value } / { name }. */
export function settingText(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (value && typeof value === "object") {
    const { value: inner, name } = value as { value?: unknown; name?: unknown };
    return settingText(inner ?? name ?? "");
  }
  return "";
}

function parseIdList(value: unknown): string[] {
  const raw = settingText(value);
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string" && x.length > 0)
      : [];
  } catch {
    return [];
  }
}

let cached: Promise<StoreSettings> | null = null;

export const storeSettingsService = {
  /** Settings saved in the admin panel; built-in text fills anything not set. */
  getPublic(): Promise<StoreSettings> {
    cached ??= apiRequest<ApiResponse<Record<string, unknown>>>(
      "/cms/settings/public"
    )
      .then(({ data }) => ({
        supportEmail:
          settingText(data?.support_email) ||
          DEFAULT_STORE_SETTINGS.supportEmail,
        supportPhone:
          settingText(data?.support_phone) ||
          DEFAULT_STORE_SETTINGS.supportPhone,
        whatsappNumber:
          settingText(data?.whatsapp_number) ||
          settingText(data?.support_phone) ||
          DEFAULT_STORE_SETTINGS.whatsappNumber,
        supportHours:
          settingText(data?.support_hours) ||
          DEFAULT_STORE_SETTINGS.supportHours,
        featuredHeading:
          settingText(data?.homepage_featured_heading) ||
          DEFAULT_STORE_SETTINGS.featuredHeading,
        announcementText:
          settingText(data?.announcement_text) ||
          DEFAULT_STORE_SETTINGS.announcementText,
        announcementLink:
          settingText(data?.announcement_link) ||
          DEFAULT_STORE_SETTINGS.announcementLink,
        showPromo: data?.homepage_show_promo !== false,
        featuredCategoryIds: parseIdList(data?.homepage_featured_category_ids),
        trendyCategoryIds: parseIdList(data?.homepage_trendy_category_ids),
        categoryExtras: (() => {
          const raw = settingText(data?.category_extras);
          if (!raw) return {};
          try {
            const parsed = JSON.parse(raw);
            return parsed && typeof parsed === "object" ? parsed : {};
          } catch {
            return {};
          }
        })(),
        social: {
          instagram: webUrl(data?.social_instagram),
          facebook: webUrl(data?.social_facebook),
          youtube: webUrl(data?.social_youtube),
          x: webUrl(data?.social_x),
          linkedin: webUrl(data?.social_linkedin),
        },
      }))
      .catch(() => {
        cached = null;
        return DEFAULT_STORE_SETTINGS;
      });
    return cached;
  },

  async save(key: string, value: string | boolean, group: string) {
    await apiRequest("/admin/settings", {
      method: "PUT",
      body: JSON.stringify({ key, value, group }),
    });
    cached = null;
  },
};
