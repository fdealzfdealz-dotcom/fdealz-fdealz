"use client";

import type { ReactNode } from "react";
import { useStoreSettings } from "@/components/StoreContact";
import { toWhatsAppDigits } from "@/components/WhatsAppButton";

/** The one product photo shown on the dark panel. */
const SHOWCASE_IMAGE = {
  src: "/images/hero/electrical-tools.webp",
  alt: "Insulated pliers, screwdrivers and a voltage tester",
};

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

function Channel({
  icon,
  label,
  value,
  href,
  external,
}: {
  icon: ReactNode;
  label: string;
  value: string;
  href?: string;
  external?: boolean;
}) {
  const body = (
    <>
      <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-teal-50 text-teal-700 transition-colors duration-300 group-hover:bg-teal-700 group-hover:text-white">
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-500">
          {label}
        </span>
        <span className="block text-sm font-semibold text-slate-900 [overflow-wrap:anywhere] group-hover:text-teal-800">
          {value}
        </span>
      </span>
      {href && (
        <span
          aria-hidden="true"
          className="ml-auto text-slate-300 transition group-hover:translate-x-1 group-hover:text-teal-700"
        >
          →
        </span>
      )}
    </>
  );
  const className =
    "card-glow group flex items-center gap-3.5 rounded-2xl border border-slate-200 bg-white p-3.5 hover:-translate-y-0.5 hover:border-teal-400/60";
  return href ? (
    <a
      href={href}
      data-reveal
      className={className}
      {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    >
      {body}
    </a>
  ) : (
    <div data-reveal className={className}>
      {body}
    </div>
  );
}

/** Dark panel with a single product photo and the support headline. */
export function ContactHero() {
  return (
    <div className="relative flex h-full flex-col overflow-hidden rounded-3xl bg-gradient-to-br from-[#06333f] via-[#0a4b56] to-teal-800 p-6 text-white shadow-xl shadow-teal-950/20 sm:p-7">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-teal-400/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-16 h-64 w-64 rounded-full bg-[#3ee8c4]/10 blur-3xl"
      />

      <div className="relative flex flex-1 items-center justify-center py-2">
        <div
          aria-hidden="true"
          className="absolute h-56 w-56 rounded-full border border-[#3ee8c4]/40 shadow-[0_0_70px_rgba(62,232,196,0.25)] sm:h-64 sm:w-64"
        />
        <div className="hero-float relative w-full max-w-[18rem] rounded-3xl bg-white p-4 shadow-2xl shadow-black/30 ring-1 ring-white/60">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={SHOWCASE_IMAGE.src}
            alt={SHOWCASE_IMAGE.alt}
            className="aspect-square w-full object-contain"
          />
          <span className="absolute -bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-[#3ee8c4] px-3 py-1 text-[11px] font-bold text-[#06333f] shadow-lg">
            Genuine parts · GST invoice
          </span>
        </div>
      </div>

      <div className="relative mt-6">
        <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-[#3ee8c4]">
          Talk to an expert
        </p>
        <h2 className="mt-1.5 text-2xl font-extrabold leading-tight tracking-tight">
          Genuine electrical &amp; audio parts, with real people behind them.
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-teal-50/80">
          Product selection, order tracking, GST invoices and bulk quotes:
          our team replies within 24 business hours.
        </p>
      </div>
    </div>
  );
}

/**
 * Every way to reach the store (from Admin > Settings) and the support notes.
 */
export function ContactChannels() {
  const { supportEmail, supportPhone, supportHours, whatsappNumber } =
    useStoreSettings();
  const waDigits = toWhatsAppDigits(whatsappNumber);

  return (
    <div className="space-y-5">
      {/* Ways to reach us */}
      <div className="grid gap-3 sm:grid-cols-2">
        <Channel
          icon={ICONS.mail}
          label="Email us"
          value={supportEmail}
          href={`mailto:${supportEmail}`}
        />
        {supportPhone && (
          <Channel
            icon={ICONS.phone}
            label="Call us"
            value={supportPhone}
            href={`tel:${supportPhone.replace(/[^+\d]/g, "")}`}
          />
        )}
        {waDigits.length >= 8 && (
          <Channel
            icon={ICONS.whatsapp}
            label="WhatsApp"
            value="Chat with our team"
            href={`https://wa.me/${waDigits}?text=${encodeURIComponent("Hello FDealz! I have a question.")}`}
            external
          />
        )}
        <Channel icon={ICONS.clock} label="Support hours" value={supportHours} />
      </div>

      {/* Support notes */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div
          data-reveal
          className="card-glow flex gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 hover:-translate-y-0.5 hover:border-teal-400/60"
        >
          <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
            {ICONS.box}
          </span>
          <div>
            <p className="text-sm font-bold text-slate-900">
              Order &amp; shipping help
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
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
          className="card-glow flex gap-3.5 rounded-2xl border border-slate-200 bg-white p-4 hover:-translate-y-0.5 hover:border-teal-400/60"
        >
          <span className="flex h-11 w-11 flex-shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-700">
            {ICONS.briefcase}
          </span>
          <div>
            <p className="text-sm font-bold text-slate-900">
              Business &amp; trade enquiries
            </p>
            <p className="mt-0.5 text-xs leading-relaxed text-slate-600">
              For bulk hardware, audio connectors or B2B GST orders, share the
              SKUs, quantity and delivery PIN code for a custom quote.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
