import React from "react";

interface BrandLogoMarkProps {
  slug: string;
  name: string;
  logoUrl?: string | null;
}

const BRAND_ACCENTS: Record<
  string,
  { bg: string; fg: string; text: string; fontClass?: string }
> = {
  acer: { bg: "#83B81A", fg: "#FFFFFF", text: "acer", fontClass: "italic tracking-tight" },
  adata: { bg: "#005BAC", fg: "#FFFFFF", text: "ADATA", fontClass: "tracking-wider" },
  "amazon-basics": { bg: "#232F3E", fg: "#FF9900", text: "amazon", fontClass: "lowercase tracking-tight" },
  amd: { bg: "#111827", fg: "#ED1C24", text: "AMD", fontClass: "tracking-widest" },
  anker: { bg: "#00A9E0", fg: "#FFFFFF", text: "ANKER", fontClass: "tracking-wider" },
  "ant-esports": { bg: "#18181B", fg: "#EF4444", text: "ANT", fontClass: "tracking-wider" },
  antec: { bg: "#0F172A", fg: "#38BDF8", text: "Antec", fontClass: "tracking-tight" },
  apc: { bg: "#D9232A", fg: "#FFFFFF", text: "APC", fontClass: "tracking-widest" },
  apple: { bg: "#111827", fg: "#FFFFFF", text: "Apple" },
  asrock: { bg: "#15803D", fg: "#FFFFFF", text: "ASRock" },
  asus: { bg: "#0F172A", fg: "#FFFFFF", text: "ASUS", fontClass: "tracking-widest" },
  benq: { bg: "#4A1D96", fg: "#FFFFFF", text: "BenQ" },
  boat: { bg: "#111827", fg: "#EF4444", text: "boAt" },
  canon: { bg: "#BC0024", fg: "#FFFFFF", text: "Canon" },
  cisco: { bg: "#049FD9", fg: "#FFFFFF", text: "CISCO" },
  "cooler-master": { bg: "#581C87", fg: "#FFFFFF", text: "CM" },
  corsair: { bg: "#111827", fg: "#FACC15", text: "CORSAIR" },
  crucial: { bg: "#0F172A", fg: "#38BDF8", text: "crucial" },
  "d-link": { bg: "#0072CE", fg: "#FFFFFF", text: "D-Link" },
  deepcool: { bg: "#0F766E", fg: "#FFFFFF", text: "DEEPCOOL" },
  dell: { bg: "#007DB8", fg: "#FFFFFF", text: "DELL" },
  epson: { bg: "#003399", fg: "#FFFFFF", text: "EPSON" },
  fdealz: { bg: "#0F766E", fg: "#FFFFFF", text: "fDealz" },
  gigabyte: { bg: "#EA580C", fg: "#FFFFFF", text: "GIGABYTE" },
  hp: { bg: "#0096D6", fg: "#FFFFFF", text: "hp" },
  intel: { bg: "#0068B5", fg: "#FFFFFF", text: "intel" },
  jbl: { bg: "#FF4500", fg: "#FFFFFF", text: "JBL" },
  kingston: { bg: "#B91C1C", fg: "#FFFFFF", text: "Kingston" },
  lenovo: { bg: "#E2231A", fg: "#FFFFFF", text: "Lenovo" },
  lg: { bg: "#A50034", fg: "#FFFFFF", text: "LG" },
  logitech: { bg: "#0F172A", fg: "#00B8FC", text: "logi" },
  microsoft: { bg: "#0F172A", fg: "#FFFFFF", text: "Microsoft" },
  msi: { bg: "#111827", fg: "#EF4444", text: "MSI" },
  netgear: { bg: "#1E293B", fg: "#38BDF8", text: "NETGEAR" },
  nvidia: { bg: "#76B900", fg: "#FFFFFF", text: "NVIDIA" },
  razer: { bg: "#111827", fg: "#44D62C", text: "RAZER" },
  samsung: { bg: "#1428A0", fg: "#FFFFFF", text: "SAMSUNG" },
  sandisk: { bg: "#DC2626", fg: "#FFFFFF", text: "SanDisk" },
  seagate: { bg: "#16A34A", fg: "#FFFFFF", text: "SEAGATE" },
  sony: { bg: "#111827", fg: "#FFFFFF", text: "SONY" },
  "tp-link": { bg: "#00A0AF", fg: "#FFFFFF", text: "tp-link" },
  ugreen: { bg: "#15803D", fg: "#FFFFFF", text: "UGREEN" },
  "western-digital": { bg: "#0F172A", fg: "#38BDF8", text: "WD" },
  zebronics: { bg: "#1E293B", fg: "#E2E8F0", text: "ZEBRONICS" },
};

/**
 * Compact brand logo mark for Featured Brands cards.
 * Uses uploaded logoUrl when present, otherwise renders a clean compact brand emblem.
 */
export function BrandLogoMark({ slug, name, logoUrl }: BrandLogoMarkProps) {
  if (logoUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={logoUrl}
        alt={name}
        className="h-7 max-w-[96px] object-contain transition-transform duration-200 group-hover:scale-105"
      />
    );
  }

  const key = slug.toLowerCase();
  const style = BRAND_ACCENTS[key];

  if (style) {
    return (
      <span
        style={{ backgroundColor: style.bg, color: style.fg }}
        className={`inline-flex h-7 items-center gap-1.5 rounded-lg px-2.5 text-[11px] font-extrabold shadow-sm transition-transform duration-200 group-hover:scale-105 ${style.fontClass ?? ""}`}
      >
        <svg
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          className="h-3 w-3 flex-shrink-0 opacity-85"
          aria-hidden="true"
        >
          <rect x="3" y="3" width="10" height="10" rx="2" />
          <path d="M6 1v2M10 1v2M6 13v2M10 13v2M1 6h2M1 10h2M13 6h2M13 10h2" />
        </svg>
        <span className="truncate">{style.text}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-slate-900 px-2.5 text-[11px] font-bold text-white shadow-sm transition-transform duration-200 group-hover:scale-105 group-hover:bg-teal-700">
      <svg
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        className="h-3 w-3 flex-shrink-0 text-teal-300"
        aria-hidden="true"
      >
        <rect x="3" y="3" width="10" height="10" rx="2" />
        <path d="M6 1v2M10 1v2M6 13v2M10 13v2M1 6h2M1 10h2M13 6h2M13 10h2" />
      </svg>
      <span className="max-w-[84px] truncate">{name}</span>
    </span>
  );
}
