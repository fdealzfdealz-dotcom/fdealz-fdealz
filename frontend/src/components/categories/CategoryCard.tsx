import Link from "next/link";

const CARD_THEMES = [
  {
    bg: "to-emerald-50/50",
    pill: "bg-emerald-100/80 text-emerald-900",
    blob: "bg-emerald-100/70",
    corner: "bg-emerald-200/60",
  },
  {
    bg: "to-amber-50/55",
    pill: "bg-amber-100/80 text-amber-900",
    blob: "bg-amber-100/70",
    corner: "bg-amber-200/60",
  },
  {
    bg: "to-teal-50/55",
    pill: "bg-teal-100/80 text-teal-900",
    blob: "bg-teal-100/70",
    corner: "bg-teal-200/60",
  },
];

/** First match wins, so specific terms come before general ones. */
const FALLBACK_IMAGES: Array<[string[], string]> = [
  [["switchgear", "mcb", "breaker"], "/images/hero/mcb-breakers.webp"],
  [
    ["connector", "banana", "audio", "speaker"],
    "/images/products/banana-plug/1.jpg",
  ],
  [["cable", "wire", "wiring"], "/images/hero/cables-coils.webp"],
  [["light", "led", "bulb"], "/images/hero/led-lighting.webp"],
  [["socket", "switch"], "/images/hero/switches-sockets.webp"],
  [["extension", "power"], "/images/hero/extension-board.webp"],
  [["tool", "tester", "meter"], "/images/hero/electrical-tools.webp"],
];

/** Uses the image uploaded in the admin panel, else a matching stock visual. */
export function getCategoryImage(cat: {
  slug: string;
  name: string;
  image?: string | null;
  children?: Array<{ slug: string; name: string }>;
}): string {
  if (cat.image) {
    return cat.image;
  }
  // The category's own name first, then its subcategories
  for (const { slug, name } of [cat, ...(cat.children ?? [])]) {
    const key = `${slug} ${name}`.toLowerCase();
    const match = FALLBACK_IMAGES.find(([words]) =>
      words.some((word) => key.includes(word))
    );
    if (match) return match[1];
  }
  return "/images/hero/mcb-breakers.webp";
}

interface CategoryCardProps {
  href: string;
  name: string;
  description: string;
  image: string;
  tag: string;
  /** Position in the grid; picks the accent colour. */
  index: number;
}

export function CategoryCard({
  href,
  name,
  description,
  image,
  tag,
  index,
}: CategoryCardProps) {
  const theme = CARD_THEMES[index % CARD_THEMES.length];
  return (
    <Link
      href={href}
      className={`group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/80 bg-gradient-to-b from-white via-white ${theme.bg} p-4 shadow-sm transition duration-300 hover:-translate-y-1 hover:border-teal-400/60 hover:shadow-xl`}
    >
      <span
        className={`relative z-10 inline-flex items-center gap-1.5 self-start rounded-full px-3 py-1 text-xs font-semibold ${theme.pill}`}
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="currentColor"
          className="h-3.5 w-3.5"
          aria-hidden="true"
        >
          <path d="M13 2 4 14h7l-1 8 9-12h-7l1-8Z" />
        </svg>
        {tag}
      </span>

      <div className="relative my-3 flex h-28 items-center justify-center">
        <div
          aria-hidden="true"
          className={`absolute h-24 w-36 rounded-[44%_56%_62%_38%/48%_44%_56%_52%] ${theme.blob} transition-transform duration-300 group-hover:scale-105`}
        />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image}
          alt=""
          className="relative z-10 h-24 w-full object-contain mix-blend-multiply transition-transform duration-300 group-hover:scale-105"
        />
      </div>

      <div className="relative z-10">
        <h3 className="text-base font-extrabold tracking-tight text-slate-900 group-hover:text-teal-800">
          {name}
        </h3>
        <p className="mt-0.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
          {description}
        </p>
        <span className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-teal-700">
          Shop now
          <span
            aria-hidden="true"
            className="transition-transform group-hover:translate-x-1"
          >
            →
          </span>
        </span>
      </div>

      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-7 -right-7 h-16 w-16 rounded-full ${theme.corner}`}
      />
    </Link>
  );
}
