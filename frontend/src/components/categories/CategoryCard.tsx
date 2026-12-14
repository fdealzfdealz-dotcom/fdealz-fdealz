import Link from "next/link";

/** First match wins, so specific terms come before general ones. */
const FALLBACK_IMAGES: Array<[string[], string]> = [
  [["switchgear", "mcb", "breaker", "rccb"], "/images/hero/mcb-breakers.webp"],
  // Before connectors, so "Switches, Sockets & Plugs" is not matched by "plug"
  [["socket", "switch"], "/images/hero/switches-sockets.webp"],
  [
    ["connector", "banana", "audio", "speaker", "jack", "plug"],
    "/images/hero/audio-connectors.webp",
  ],
  [["cable", "wire", "wiring"], "/images/hero/cables-coils.webp"],
  [["light", "led", "bulb", "lamp"], "/images/hero/led-lighting.webp"],
  [["extension", "power"], "/images/hero/extension-board.webp"],
  [["tester", "meter", "multimeter"], "/images/hero/multimeter.webp"],
  [["tool"], "/images/hero/electrical-tools.webp"],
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

function countLabel(count: number | undefined): string {
  if (!count) return "Browse range";
  return `${count} ${count === 1 ? "Product" : "Products"}`;
}

interface CategoryCardProps {
  href: string;
  name: string;
  image: string;
  productCount?: number;
  /** Filled teal, for the lead card of a row. */
  highlighted?: boolean;
  className?: string;
}

export function CategoryCard({
  href,
  name,
  image,
  productCount,
  highlighted = false,
  className = "",
}: CategoryCardProps) {
  return (
    <Link
      href={href}
      data-reveal
      data-category-card
      data-lead={highlighted ? "" : undefined}
      className={`card-glow group flex flex-col items-center rounded-2xl border p-3 text-center hover:-translate-y-1.5 sm:p-4 ${
        highlighted
          ? "border-teal-700 bg-teal-700 text-white shadow-lg shadow-teal-900/20 hover:bg-teal-800"
          : "border-slate-200 bg-white text-slate-900 hover:border-teal-700 hover:bg-teal-700 hover:text-white"
      } ${className}`}
    >
      <span
        data-category-image
        className="card-shine relative flex aspect-square w-full max-w-[7.5rem] items-center justify-center overflow-hidden rounded-2xl bg-white p-2 shadow-sm ring-1 ring-slate-100 sm:max-w-[8.5rem]"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={image}
          alt=""
          loading="lazy"
          className="h-full w-full object-contain transition-transform duration-300 group-hover:scale-110"
        />
      </span>
      <span className="mt-3 block w-full">
        <span
          className="line-clamp-2 text-[15px] font-bold leading-snug tracking-tight"
        >
          {name}
        </span>
        <span
          data-category-count
          className={`mt-1 block text-xs transition-colors duration-300 ${
            highlighted
              ? "text-teal-50/90"
              : "text-slate-500 group-hover:text-teal-50/90"
          }`}
        >
          {countLabel(productCount)}
        </span>
      </span>
    </Link>
  );
}
