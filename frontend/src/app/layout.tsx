import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { GoogleAnalytics } from "@/components/analytics/GoogleAnalytics";
import { JsonLd } from "@/components/seo/JsonLd";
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
const appName = process.env.NEXT_PUBLIC_APP_NAME ?? "FDealz";
const gscVerification = process.env.NEXT_PUBLIC_GSC_VERIFICATION?.trim();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: appName,
    template: `%s | ${appName}`,
  },
  description:
    "Professional electrical components, cables, and audio electronics.",
  alternates: {
    canonical: siteUrl,
  },
  openGraph: {
    type: "website",
    siteName: appName,
    title: appName,
    description:
      "Professional electrical components, cables, and audio electronics.",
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

const organizationSchema = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: appName,
  url: siteUrl,
  logo: `${siteUrl}/images/brand/fdealz-logo.png`,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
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
      </body>
    </html>
  );
}
