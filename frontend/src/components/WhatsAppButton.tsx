"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useStoreSettings } from "@/components/StoreContact";

/** Pages where a floating button would get in the way. */
const HIDDEN_ON = ["/admin", "/checkout"];

/** wa.me wants digits only, with the country code; Indian 10-digit numbers get 91. */
export function toWhatsAppDigits(phone: string): string {
  let digits = phone.replace(/\D/g, "");
  if (digits.startsWith("0")) digits = digits.replace(/^0+/, "");
  if (digits.length === 10) digits = `91${digits}`;
  return digits;
}

/**
 * Green WhatsApp chat button fixed to the bottom-right of every store page.
 * Uses the WhatsApp number from Admin > Settings (else the support phone);
 * shows nothing while neither is set.
 */
export function WhatsAppButton() {
  const pathname = usePathname() ?? "";
  const { whatsappNumber } = useStoreSettings();
  const [pageUrl, setPageUrl] = useState("");

  useEffect(() => {
    setPageUrl(window.location.href);
  }, [pathname]);

  const digits = toWhatsAppDigits(whatsappNumber);
  if (HIDDEN_ON.some((p) => pathname.startsWith(p))) {
    return null;
  }

  const message = pathname.startsWith("/products/")
    ? `Hello FDealz! I have a question about this product: ${pageUrl}`
    : "Hello FDealz! I have a question.";
  const href =
    digits.length >= 8
      ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
      : `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      className="group fixed bottom-4 right-4 z-40 flex items-center sm:bottom-6 sm:right-6"
    >
      {/* Label slides out on hover (desktop) */}
      <span className="pointer-events-none mr-3 hidden translate-x-2 whitespace-nowrap rounded-full bg-white px-3.5 py-2 text-sm font-semibold text-slate-800 opacity-0 shadow-lg ring-1 ring-slate-200 transition duration-300 group-hover:translate-x-0 group-hover:opacity-100 sm:block">
        Chat with us
      </span>

      <span className="relative flex h-14 w-14 items-center justify-center">
        {/* Soft pulse ring */}
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full bg-[#25D366] opacity-60 motion-safe:animate-ping [animation-duration:2.2s]"
        />
        <span className="relative flex h-14 w-14 items-center justify-center rounded-full bg-[#25D366] text-white shadow-lg shadow-emerald-900/25 ring-4 ring-white transition duration-300 group-hover:scale-110 group-hover:bg-[#1ebe5b] group-active:scale-95">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            className="h-7 w-7"
            aria-hidden="true"
          >
            {/* Speech bubble */}
            <path
              d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinejoin="round"
            />
            {/* Phone handset */}
            <path
              transform="translate(7.2 7.2) scale(0.4)"
              fill="currentColor"
              d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"
            />
          </svg>
        </span>
      </span>
    </a>
  );
}
