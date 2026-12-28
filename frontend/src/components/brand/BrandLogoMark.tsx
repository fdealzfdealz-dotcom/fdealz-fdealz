"use client";

import React, { useState } from "react";

interface BrandLogoMarkProps {
  slug: string;
  name: string;
  logoUrl?: string | null;
}

const BRAND_LOGO_SOURCES: Record<
  string,
  {
    simpleIcon?: string;
    color?: string;
    domain?: string;
    bg: string;
    fg: string;
    text: string;
    fontClass?: string;
  }
> = {
  acer: { simpleIcon: "acer", color: "83B81A", domain: "acer.com", bg: "#83B81A", fg: "#FFFFFF", text: "acer", fontClass: "italic tracking-tight" },
  adata: { domain: "adata.com", bg: "#005BAC", fg: "#FFFFFF", text: "ADATA", fontClass: "tracking-wider" },
  "amazon-basics": { simpleIcon: "amazon", color: "232F3E", domain: "amazon.in", bg: "#232F3E", fg: "#FF9900", text: "amazon", fontClass: "lowercase tracking-tight" },
  amd: { simpleIcon: "amd", color: "ED1C24", domain: "amd.com", bg: "#111827", fg: "#ED1C24", text: "AMD", fontClass: "tracking-widest" },
  anker: { simpleIcon: "anker", color: "00A9E0", domain: "anker.com", bg: "#00A9E0", fg: "#FFFFFF", text: "ANKER", fontClass: "tracking-wider" },
  "ant-esports": { domain: "antesports.com", bg: "#18181B", fg: "#EF4444", text: "ANT", fontClass: "tracking-wider" },
  antec: { domain: "antec.com", bg: "#0F172A", fg: "#38BDF8", text: "Antec", fontClass: "tracking-tight" },
  apc: { simpleIcon: "schneiderelectric", color: "3DCD58", domain: "apc.com", bg: "#D9232A", fg: "#FFFFFF", text: "APC", fontClass: "tracking-widest" },
  apple: { simpleIcon: "apple", color: "111827", domain: "apple.com", bg: "#111827", fg: "#FFFFFF", text: "Apple" },
  asrock: { simpleIcon: "asrock", color: "15803D", domain: "asrock.com", bg: "#15803D", fg: "#FFFFFF", text: "ASRock" },
  asus: { simpleIcon: "asus", color: "00539B", domain: "asus.com", bg: "#0F172A", fg: "#FFFFFF", text: "ASUS", fontClass: "tracking-widest" },
  benq: { simpleIcon: "benq", color: "4A1D96", domain: "benq.com", bg: "#4A1D96", fg: "#FFFFFF", text: "BenQ" },
  boat: { domain: "boat-lifestyle.com", bg: "#111827", fg: "#EF4444", text: "boAt" },
  brother: { domain: "brother.in", bg: "#0D2EA0", fg: "#FFFFFF", text: "brother" },
  canon: { domain: "canon.co.in", bg: "#BC0024", fg: "#FFFFFF", text: "Canon" },
  cisco: { simpleIcon: "cisco", color: "049FD9", domain: "cisco.com", bg: "#049FD9", fg: "#FFFFFF", text: "CISCO" },
  "cooler-master": { simpleIcon: "coolermaster", color: "581C87", domain: "coolermaster.com", bg: "#581C87", fg: "#FFFFFF", text: "CM" },
  corsair: { simpleIcon: "corsair", color: "111827", domain: "corsair.com", bg: "#111827", fg: "#FACC15", text: "CORSAIR" },
  crucial: { domain: "crucial.com", bg: "#0F172A", fg: "#38BDF8", text: "crucial" },
  "d-link": { simpleIcon: "dlink", color: "0072CE", domain: "dlink.com", bg: "#0072CE", fg: "#FFFFFF", text: "D-Link" },
  deepcool: { domain: "deepcool.com", bg: "#0F766E", fg: "#FFFFFF", text: "DEEPCOOL" },
  dell: { simpleIcon: "dell", color: "007DB8", domain: "dell.com", bg: "#007DB8", fg: "#FFFFFF", text: "DELL" },
  epson: { simpleIcon: "epson", color: "003399", domain: "epson.co.in", bg: "#003399", fg: "#FFFFFF", text: "EPSON" },
  fdealz: { bg: "#0F766E", fg: "#FFFFFF", text: "fDealz" },
  gigabyte: { simpleIcon: "gigabyte", color: "EA580C", domain: "gigabyte.com", bg: "#EA580C", fg: "#FFFFFF", text: "GIGABYTE" },
  hp: { simpleIcon: "hp", color: "0096D6", domain: "hp.com", bg: "#0096D6", fg: "#FFFFFF", text: "hp" },
  intel: { simpleIcon: "intel", color: "0068B5", domain: "intel.com", bg: "#0068B5", fg: "#FFFFFF", text: "intel" },
  jbl: { simpleIcon: "jbl", color: "FF4500", domain: "jbl.com", bg: "#FF4500", fg: "#FFFFFF", text: "JBL" },
  kingston: { domain: "kingston.com", bg: "#B91C1C", fg: "#FFFFFF", text: "Kingston" },
  lenovo: { simpleIcon: "lenovo", color: "E2231A", domain: "lenovo.com", bg: "#E2231A", fg: "#FFFFFF", text: "Lenovo" },
  lg: { simpleIcon: "lg", color: "A50034", domain: "lg.com", bg: "#A50034", fg: "#FFFFFF", text: "LG" },
  logitech: { simpleIcon: "logitech", color: "00B8FC", domain: "logitech.com", bg: "#0F172A", fg: "#00B8FC", text: "logi" },
  microsoft: { domain: "microsoft.com", bg: "#0F172A", fg: "#FFFFFF", text: "Microsoft" },
  msi: { simpleIcon: "msi", color: "FF0000", domain: "msi.com", bg: "#111827", fg: "#EF4444", text: "MSI" },
  netgear: { simpleIcon: "netgear", color: "1E293B", domain: "netgear.com", bg: "#1E293B", fg: "#38BDF8", text: "NETGEAR" },
  nvidia: { simpleIcon: "nvidia", color: "76B900", domain: "nvidia.com", bg: "#76B900", fg: "#FFFFFF", text: "NVIDIA" },
  nzxt: { simpleIcon: "nzxt", color: "111827", domain: "nzxt.com", bg: "#111827", fg: "#FFFFFF", text: "NZXT" },
  razer: { simpleIcon: "razer", color: "44D62C", domain: "razer.com", bg: "#111827", fg: "#44D62C", text: "RAZER" },
  samsung: { simpleIcon: "samsung", color: "1428A0", domain: "samsung.com", bg: "#1428A0", fg: "#FFFFFF", text: "SAMSUNG" },
  sandisk: { domain: "sandisk.com", bg: "#DC2626", fg: "#FFFFFF", text: "SanDisk" },
  seagate: { simpleIcon: "seagate", color: "16A34A", domain: "seagate.com", bg: "#16A34A", fg: "#FFFFFF", text: "SEAGATE" },
  sony: { simpleIcon: "sony", color: "111827", domain: "sony.co.in", bg: "#111827", fg: "#FFFFFF", text: "SONY" },
  steelseries: { simpleIcon: "steelseries", color: "111827", domain: "steelseries.com", bg: "#111827", fg: "#FFFFFF", text: "SteelSeries" },
  "tp-link": { simpleIcon: "tplink", color: "00A0AF", domain: "tp-link.com", bg: "#00A0AF", fg: "#FFFFFF", text: "tp-link" },
  ubiquiti: { simpleIcon: "ubiquiti", color: "0559C9", domain: "ui.com", bg: "#0559C9", fg: "#FFFFFF", text: "UniFi" },
  ugreen: { domain: "ugreen.com", bg: "#15803D", fg: "#FFFFFF", text: "UGREEN" },
  "western-digital": { simpleIcon: "westerndigital", color: "0055A6", domain: "westerndigital.com", bg: "#0F172A", fg: "#38BDF8", text: "WD" },
  xiaomi: { simpleIcon: "xiaomi", color: "FF6900", domain: "mi.com", bg: "#FF6900", fg: "#FFFFFF", text: "Xiaomi" },
  zebronics: { domain: "zebronics.com", bg: "#1E293B", fg: "#E2E8F0", text: "ZEBRONICS" },
};

/**
 * Compact brand logo mark for Featured Brands cards.
 * Prefers admin logoUrl, then official SVG/domain logos, with styled fallback.
 */
export function BrandLogoMark({ slug, name, logoUrl }: BrandLogoMarkProps) {
  const key = slug.toLowerCase();
  const entry = BRAND_LOGO_SOURCES[key];

  const candidates: string[] = [];
  if (logoUrl) candidates.push(logoUrl);
  if (entry?.simpleIcon) {
    candidates.push(
      `https://cdn.simpleicons.org/${entry.simpleIcon}/${entry.color ?? "0F172A"}`
    );
  }
  if (entry?.domain) {
    candidates.push(`https://logo.clearbit.com/${entry.domain}`);
  }

  const [attempt, setAttempt] = useState(0);
  const activeSrc = candidates[attempt];

  if (activeSrc) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={activeSrc}
        alt={name}
        loading="lazy"
        onError={() => setAttempt((prev) => prev + 1)}
        className="h-7 max-w-[96px] object-contain transition-transform duration-200 group-hover:scale-105"
      />
    );
  }

  if (entry) {
    return (
      <span
        style={{ backgroundColor: entry.bg, color: entry.fg }}
        className={`inline-flex h-7 items-center rounded-lg px-2.5 text-[11px] font-extrabold shadow-sm transition-transform duration-200 group-hover:scale-105 ${entry.fontClass ?? ""}`}
      >
        <span className="truncate">{entry.text}</span>
      </span>
    );
  }

  return (
    <span className="inline-flex h-7 items-center rounded-lg bg-slate-900 px-2.5 text-[11px] font-bold text-white shadow-sm transition-transform duration-200 group-hover:scale-105 group-hover:bg-teal-700">
      <span className="max-w-[84px] truncate">{name}</span>
    </span>
  );
}
