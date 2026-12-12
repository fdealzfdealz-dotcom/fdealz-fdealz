"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import Script from "next/script";

const CONSENT_STORAGE_KEY = "ee_analytics_consent";

type ConsentState = "granted" | "denied" | "unset";

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

export function getAnalyticsConsent(): ConsentState {
  if (typeof window === "undefined") return "unset";
  try {
    const val = window.localStorage.getItem(CONSENT_STORAGE_KEY);
    if (val === "granted" || val === "denied") return val;
  } catch {
    // ignore storage errors
  }
  return "unset";
}

export function trackAnalyticsEvent(
  eventName: string,
  params?: Record<string, unknown>,
): void {
  if (typeof window === "undefined") return;
  if (getAnalyticsConsent() !== "granted") return;
  if (typeof window.gtag === "function") {
    window.gtag("event", eventName, params ?? {});
  }
}

export function GoogleAnalytics() {
  const measurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() || "";
  // The consent prompt is for shoppers; in the admin it would cover the sidebar
  const isAdminPage = usePathname().startsWith("/admin");
  const [consent, setConsent] = useState<ConsentState>("unset");
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setConsent(getAnalyticsConsent());
  }, []);

  const handleConsent = (next: "granted" | "denied") => {
    try {
      window.localStorage.setItem(CONSENT_STORAGE_KEY, next);
    } catch {
      // ignore storage errors
    }
    setConsent(next);
  };

  return (
    <>
      {measurementId && consent === "granted" && (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(measurementId)}`}
            strategy="afterInteractive"
          />
          <Script id="ga4-init" strategy="afterInteractive">
            {`
              window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              window.gtag = gtag;
              gtag('js', new Date());
              gtag('config', '${measurementId}', { anonymize_ip: true });
            `}
          </Script>
        </>
      )}

      {mounted && !isAdminPage && consent === "unset" && (
        <div
          role="dialog"
          aria-label="Cookie and analytics consent"
          className="fixed bottom-4 left-4 right-4 z-50 rounded-2xl sm:right-auto sm:max-w-sm border border-slate-200 bg-white p-4 shadow-lg"
        >
          <p className="text-xs leading-relaxed text-slate-600">
            We use privacy-friendly analytics cookies to understand storefront
            traffic and improve shopping experience. You can accept or decline
            analytics tracking at any time.
          </p>
          <div className="mt-3 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => handleConsent("denied")}
              className="rounded-full border border-slate-300 px-4 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Decline
            </button>
            <button
              type="button"
              onClick={() => handleConsent("granted")}
              className="rounded-full bg-teal-700 px-4 py-1.5 text-xs font-semibold text-white hover:bg-teal-800"
            >
              Accept Analytics
            </button>
          </div>
        </div>
      )}
    </>
  );
}
