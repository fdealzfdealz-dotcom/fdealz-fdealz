import Link from "next/link";
import type { ReactNode } from "react";

type IconName =
  | "switchgear"
  | "headphones"
  | "speaker"
  | "connector"
  | "cable"
  | "lighting"
  | "socket"
  | "power"
  | "tools"
  | "grid";

/** Line icons on a 24 x 24 grid, drawn with currentColor. */
const ICONS: Record<IconName, ReactNode> = {
  switchgear: (
    <>
      <rect x="5" y="3" width="14" height="18" rx="2" />
      <path d="m13 7-3 5h4l-3 5" />
    </>
  ),
  headphones: (
    <>
      <path d="M3 14v-2a9 9 0 0 1 18 0v2" />
      <path d="M3 14h3a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H5a2 2 0 0 1-2-2Z" />
      <path d="M21 14h-3a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h1a2 2 0 0 0 2-2Z" />
    </>
  ),
  speaker: (
    <>
      <rect x="5" y="2" width="14" height="20" rx="2" />
      <circle cx="12" cy="14" r="4" />
      <circle cx="12" cy="6" r="1" />
    </>
  ),
  connector: (
    <>
      <path d="M9 2v5M15 2v5" />
      <path d="M6 7h12v4a6 6 0 0 1-12 0Z" />
      <path d="M12 17v5" />
    </>
  ),
  cable: (
    <>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="5" />
      <path d="M21 12h2" />
    </>
  ),
  lighting: (
    <>
      <path d="M9 18h6M10 22h4" />
      <path d="M12 2a7 7 0 0 0-4 12.7c.6.5 1 1.3 1 2.3h6c0-1 .4-1.8 1-2.3A7 7 0 0 0 12 2Z" />
    </>
  ),
  socket: (
    <>
      <rect x="3" y="3" width="18" height="18" rx="4" />
      <path d="M9 9v3M15 9v3M10 16h4" />
    </>
  ),
  power: (
    <>
      <rect x="2" y="8" width="20" height="8" rx="2" />
      <path d="M6 11v2M10 11v2M14 11v2M18 11v2" />
    </>
  ),
  tools: (
    <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.8-3.8a6 6 0 0 1-7.9 7.9l-6.9 6.9a2.1 2.1 0 0 1-3-3l6.9-6.9a6 6 0 0 1 7.9-7.9Z" />
  ),
  grid: (
    <>
      <rect x="3" y="3" width="7" height="7" rx="1.5" />
      <rect x="14" y="3" width="7" height="7" rx="1.5" />
      <rect x="3" y="14" width="7" height="7" rx="1.5" />
      <rect x="14" y="14" width="7" height="7" rx="1.5" />
    </>
  ),
};

/** First match wins, so specific terms come before general ones. */
const ICON_KEYWORDS: Array<[string[], IconName]> = [
  [["switchgear", "mcb", "breaker", "rccb", "distribution"], "switchgear"],
  [["headphone", "earphone", "microphone", "mic"], "headphones"],
  [["speaker", "amplifier", "home theater", "theatre"], "speaker"],
  [["connector", "banana", "plug", "adapter", "jack"], "connector"],
  [["audio"], "headphones"],
  [["cable", "wire", "wiring"], "cable"],
  [["light", "led", "bulb", "lamp"], "lighting"],
  [["socket", "switch"], "socket"],
  [["extension", "power", "ups", "inverter"], "power"],
  [["tool", "tester", "meter"], "tools"],
];

/** Picks an icon from the category's name and slug, then its subcategories'. */
export function getCategoryIcon(cat: {
  slug: string;
  name: string;
  children?: Array<{ slug: string; name: string }>;
}): IconName {
  for (const { slug, name } of [cat, ...(cat.children ?? [])]) {
    const key = `${slug} ${name}`.toLowerCase();
    const match = ICON_KEYWORDS.find(([words]) =>
      words.some((word) => key.includes(word))
    );
    if (match) return match[1];
  }
  return "grid";
}

export function CategoryIcon({
  name,
  className = "h-5 w-5",
}: {
  name: IconName;
  className?: string;
}) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {ICONS[name]}
    </svg>
  );
}

function countLabel(count: number | undefined): string {
  if (!count) return "Browse range";
  return `${count} ${count === 1 ? "Product" : "Products"}`;
}

interface CategoryCardProps {
  href: string;
  name: string;
  icon: IconName;
  productCount?: number;
  /** Filled teal, for the lead card of a row. */
  highlighted?: boolean;
}

export function CategoryCard({
  href,
  name,
  icon,
  productCount,
  highlighted = false,
}: CategoryCardProps) {
  return (
    <Link
      href={href}
      className={`group flex min-h-[8.5rem] flex-col justify-between rounded-2xl border p-4 transition duration-200 hover:-translate-y-0.5 sm:p-5 ${
        highlighted
          ? "border-teal-700 bg-teal-700 text-white shadow-lg shadow-teal-900/20 hover:bg-teal-800"
          : "border-slate-200 bg-white text-slate-900 hover:border-teal-600 hover:shadow-md"
      }`}
    >
      <span
        className={`flex h-11 w-11 items-center justify-center rounded-xl transition ${
          highlighted
            ? "bg-white/20 text-white"
            : "bg-teal-50 text-teal-700 group-hover:bg-teal-100"
        }`}
      >
        <CategoryIcon name={icon} />
      </span>
      <span className="mt-4 block">
        <span
          className={`line-clamp-2 block text-[15px] font-bold leading-snug tracking-tight ${
            highlighted ? "" : "group-hover:text-teal-800"
          }`}
        >
          {name}
        </span>
        <span
          className={`mt-1 block text-xs ${
            highlighted ? "text-teal-50/90" : "text-slate-500"
          }`}
        >
          {countLabel(productCount)}
        </span>
      </span>
    </Link>
  );
}
