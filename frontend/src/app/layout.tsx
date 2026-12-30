import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { GoogleAnalytics } from "@/components/analytics/GoogleAnalytics";
import { JsonLd } from "@/components/seo/JsonLd";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { WhatsAppButton } from "@/components/WhatsAppButton";
import { settingText } from "@/services/storeSettingsService";
import { AuthProvider, StorefrontProvider } from "@/store";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000"
).replace(/\/$/, "");
const defaultAppName = process.env.NEXT_PUBLIC_APP_NAME ?? "FDealz";
const apiBase =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api/v1";
const gscVerification = process.env.NEXT_PUBLIC_GSC_VERIFICATION?.trim();

/** Store name and SEO defaults saved in the admin panel. */
async function getSeoSettings() {
  let data: Record<string, unknown> = {};
  try {
    const res = await fetch(`${apiBase}/cms/settings/public`, {
      next: { revalidate: 60 },
    });
    if (res.ok) data = (await res.json())?.data ?? {};
  } catch {
    // API not reachable (for example during a build): use the built-in text
  }
  const name = settingText(data.store_name) || defaultAppName;
  const rawTitle = settingText(data.seo_default_title);
  const cleanTitle =
    rawTitle && rawTitle.toLowerCase() !== "desktop"
      ? rawTitle
      : `${name} — Computer Hardware, Electrical & Audio Components`;
  return {
    name,
    title: cleanTitle,
    description:
      settingText(data.seo_default_description) ||
      "Shop with factory deals for computer hardware, precision electrical components, industrial cabling, and audio electronics.",
  };
}

export async function generateMetadata(): Promise<Metadata> {
  const { name, title, description } = await getSeoSettings();
  return {
    metadataBase: new URL(siteUrl),
    title: {
      default: title,
      template: `%s | ${name}`,
    },
    description,
    alternates: {
      canonical: siteUrl,
    },
    openGraph: {
      type: "website",
      siteName: name,
      title,
      description,
      url: siteUrl,
    },
    ...(gscVerification
      ? {
          verification: {
            google: gscVerification,
          },
        }
      : {}),
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const { name } = await getSeoSettings();
  const organizationSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name,
    url: siteUrl,
    logo: `${siteUrl}/images/brand/fdealz-logo.png`,
  };

  return (
    <html lang="en" className={inter.variable}>
      <body
        className={`${inter.className} min-h-screen bg-white text-slate-900 antialiased`}
      >
        <JsonLd data={organizationSchema} />
        <AuthProvider>
          <StorefrontProvider>{children}</StorefrontProvider>
        </AuthProvider>
        <GoogleAnalytics />
        <ScrollReveal />
        <WhatsAppButton />
      </body>
    </html>
  );
}
