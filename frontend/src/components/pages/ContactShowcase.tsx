"use client";

import type { ReactNode } from "react";
import { useStoreSettings } from "@/components/StoreContact";
import { toWhatsAppDigits } from "@/components/WhatsAppButton";

function Icon({ children }: { children: ReactNode }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className="h-5 w-5"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

const ICONS = {
  mail: (
    <Icon>
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="m22 7-10 6L2 7" />
    </Icon>
  ),
  phone: (
    <Icon>
      <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
    </Icon>
  ),
  whatsapp: (
    <Icon>
      <path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z" />
      <path
        transform="translate(7.2 7.2) scale(0.4)"
        fill="currentColor"
        stroke="none"
        d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"
      />
    </Icon>
  ),
  clock: (
    <Icon>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </Icon>
  ),
  box: (
    <Icon>
      <path d="M21 8 12 3 3 8v8l9 5 9-5Z" />
      <path d="m3 8 9 5 9-5M12 13v8" />
    </Icon>
  ),
  briefcase: (
    <Icon>
      <rect x="2" y="7" width="20" height="14" rx="2" />
      <path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2M2 13h20" />
    </Icon>
  ),
};

/** Dark executive support panel with direct contact channels. */
export function ContactHero() {
  const { supportEmail, supportPhone, supportHours, whatsappNumber } =
    useStoreSettings();
  const waDigits = toWhatsAppDigits(whatsappNumber);

  return (
    <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-3xl bg-gradient-to-br from-[#031d25] via-[#06333f] to-[#0a4b56] p-6 text-white shadow-xl shadow-teal-950/20 sm:p-8">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-[#3ee8c4]/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-teal-400/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.06] [background-image:radial-gradient(rgba(255,255,255,0.9)_1px,transparent_1px)] [background-size:20px_20px]"
      />

      <div className="relative">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#3ee8c4]/30 bg-[#3ee8c4]/10 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-[#5ef0d1]">
          <span className="h-1.5 w-1.5 rounded-full bg-[#3ee8c4]" />
          Customer &amp; Trade Desk
        </div>

        <h1 className="mt-4 text-2xl font-extrabold leading-tight tracking-tight sm:text-3xl">
          Contact FDealz Support
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-slate-200/90">
          Product selection, order tracking, GST invoices, or contractor bulk
          quotes — our support team responds within 24 business hours.
        </p>

        <div className="mt-7 space-y-3">
          <a
            href={`mailto:${supportEmail}`}
            className="group flex items-center gap-3.5 rounded-2xl border border-white/15 bg-white/[0.07] p-3.5 backdrop-blur-sm transition hover:border-[#3ee8c4]/50 hover:bg-white/[0.12]"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#3ee8c4]/15 text-[#3ee8c4]">
              {ICONS.mail}
            </span>
            <span className="min-w-0">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-teal-200/80">
                Email Support
              </span>
              <span className="block text-sm font-semibold text-white [overflow-wrap:anywhere]">
                {supportEmail}
              </span>
            </span>
          </a>

          {supportPhone && (
            <a
              href={`tel:${supportPhone.replace(/[^+\d]/g, "")}`}
              className="group flex items-center gap-3.5 rounded-2xl border border-white/15 bg-white/[0.07] p-3.5 backdrop-blur-sm transition hover:border-[#3ee8c4]/50 hover:bg-white/[0.12]"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#3ee8c4]/15 text-[#3ee8c4]">
                {ICONS.phone}
              </span>
              <span className="min-w-0">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-teal-200/80">
                  Call Us
                </span>
                <span className="block text-sm font-semibold text-white">
                  {supportPhone}
                </span>
              </span>
            </a>
          )}

          {waDigits.length >= 8 && (
            <a
              href={`https://wa.me/${waDigits}?text=${encodeURIComponent("Hello FDealz! I have a question.")}`}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-3.5 rounded-2xl border border-white/15 bg-white/[0.07] p-3.5 backdrop-blur-sm transition hover:border-[#3ee8c4]/50 hover:bg-white/[0.12]"
            >
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#25D366]/20 text-[#25D366]">
                {ICONS.whatsapp}
              </span>
              <span className="min-w-0">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-teal-200/80">
                  WhatsApp Desk
                </span>
                <span className="block text-sm font-semibold text-white">
                  Chat with our team →
                </span>
              </span>
            </a>
          )}

          <div className="flex items-center gap-3.5 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 text-teal-200">
              {ICONS.clock}
            </span>
            <span className="min-w-0">
              <span className="block text-[10px] font-bold uppercase tracking-wider text-teal-200/80">
                Support Hours
              </span>
              <span className="block text-sm font-semibold text-white">
                {supportHours}
              </span>
            </span>
          </div>
        </div>
      </div>

      <div className="relative mt-6 flex flex-wrap items-center gap-2 border-t border-white/15 pt-4 text-[11px] font-semibold text-teal-100/90">
        <span className="rounded-full bg-white/10 px-2.5 py-1">
          GST-Compliant B2B Billing
        </span>
        <span className="rounded-full bg-white/10 px-2.5 py-1">
          Pan-India Dispatch
        </span>
      </div>
    </div>
  );
}

/**
 * Support notes for order help and B2B/trade enquiries.
 */
export function ContactChannels() {
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <div
        data-reveal
        className="card-glow flex gap-3.5 rounded-2xl border border-slate-200 bg-white p-5 hover:-translate-y-0.5 hover:border-teal-400/60"
      >
        <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
          {ICONS.box}
        </span>
        <div>
          <p className="text-sm font-bold text-slate-900">
            Order &amp; shipping help
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            Include your order number (e.g.{" "}
            <span className="font-mono font-semibold text-slate-800">
              ORD-001
            </span>
            ) so we can track your shipment or GST invoice faster.
          </p>
        </div>
      </div>
      <div
        data-reveal
        className="card-glow flex gap-3.5 rounded-2xl border border-slate-200 bg-white p-5 hover:-translate-y-0.5 hover:border-teal-400/60"
      >
        <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
          {ICONS.briefcase}
        </span>
        <div>
          <p className="text-sm font-bold text-slate-900">
            Business &amp; trade enquiries
          </p>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">
            For bulk hardware, audio connectors or B2B GST orders, share the
            SKUs, quantity and delivery PIN code for a custom quote.
          </p>
        </div>
      </div>
    </div>
  );
}
